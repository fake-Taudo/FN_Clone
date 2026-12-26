// Ballons: glänzende, runde Ballons mit kurzem Knoten. Jede Farbe steht für eine Stärke, Muster und Material machen die
// besonderen unverwechselbar (Zebrastreifen, Blei, Regenbogen, rissige Tonschale). Drei Zusätze liegen darüber:
// Camo = Tarnflecken, Regrow = Herzform, Fortified = Metallbänder. Alles prozedural, keine Bilddateien.
// Ursprung = Punkt auf der Wegmitte. Gezeichnet wird einmal je Sprite; Schweben und Pendeln macht der Renderer.
import { INK, alpha, ellipse, mix, polygon, rrect, shade, type Ctx } from "./art";

export interface EnemyLook {
  id: string;
  form: string;
  color: string;
  /** Kollisionsradius × Darstellungsfaktor, in Welt-Pixeln. */
  size: number;
  kind: "ballon" | "luftschiff" | "boss";
  muster?: string;
  /** Faktor für die gezeichnete Größe. */
  groesse?: number;
  /** Länge in Zellen (Luftschiffe, Bosse). */
  laenge?: number;
}

/** Zusätze am Sprite. Für Luftschiffe: fort = Panzerplatten, zombie = untotes Luftschiff, elite = Elite-Boss, schale = Panzer hält noch. */
export const MOD = { camo: 1, regen: 2, fort: 4, super: 8, zombie: 1, elite: 2, schale: 8 } as const;

export interface DrawOpts {
  /** 0 heil, 1–3 immer stärker beschädigt. */
  dmg?: number;
  /** Bitmaske aus MOD. */
  mods?: number;
  /** Feine Details (nur bei ausreichender Bildschirmgröße). */
  detail?: boolean;
  /** Farbenblind-Modus: zusätzliche Muster auf den einfarbigen Ballons. */
  cb?: boolean;
  /** Boss-Stufe 1–5 (mehr Anbauten je Stufe). */
  stufe?: number;
  /** Symbol (HUD, Werkbuch): der Körper füllt das Bild. */
  icon?: boolean;
}

/** Maße eines Ballons in Welt-Pixeln (Ursprung Bodenpunkt). */
export function balloonGeom(L: EnemyLook): { s: number; rx: number; ry: number; knot: number; cy: number } {
  const s = L.size, g = L.groesse ?? 1;
  const rx = 0.76 * s * g, ry = 0.88 * s * g, knot = 0.3 * s * g + 0.04 * s;
  return { s, rx, ry, knot, cy: knot - ry };
}

/** Senkrechter Abstand der Körpermitte über dem Bodenpunkt (für Info-Blase, Treffer, Effekte). */
export function bodyLift(L: EnemyLook): number { return -balloonGeom(L).cy; }

/** Rahmen eines Symbols: Körper und Knoten (Ursprung wie beim Sprite). */
export function balloonIconBox(L: EnemyLook): { w: number; h: number; ox: number; oy: number } {
  const b = balloonBox(L), { s, knot } = balloonGeom(L);
  return { w: b.w, h: Math.ceil(b.oy + knot + s * 0.24), ox: b.ox, oy: b.oy };
}

/** Sprite-Rahmen (Breite, Höhe, Ursprung) groß genug für Körper, Herzform und Funkeln. */
export function balloonBox(L: EnemyLook): { w: number; h: number; ox: number; oy: number } {
  const { s, rx, ry, knot } = balloonGeom(L);
  const w = Math.ceil(2 * rx * 1.28 + s * 0.6), top = -knot + 2 * ry + s * 0.3;
  return { w, h: Math.ceil(top + knot + s * 0.4), ox: w / 2, oy: Math.ceil(top) };
}

function stroke(c: Ctx, col: string, w: number): void {
  c.strokeStyle = col; c.lineWidth = w; c.lineJoin = "round"; c.lineCap = "round"; c.stroke();
}

/** Ballonform: oben rund und breit, unten zum Knoten hin schmal. */
export function pear(c: Ctx, x: number, cy: number, rx: number, ry: number): void {
  const top = cy - ry, bot = cy + ry;
  c.beginPath();
  c.moveTo(x, top);
  c.bezierCurveTo(x + rx * 0.6, top, x + rx, cy - ry * 0.56, x + rx, cy - ry * 0.08);
  c.bezierCurveTo(x + rx, cy + ry * 0.44, x + rx * 0.42, bot - ry * 0.1, x, bot);
  c.bezierCurveTo(x - rx * 0.42, bot - ry * 0.1, x - rx, cy + ry * 0.44, x - rx, cy - ry * 0.08);
  c.bezierCurveTo(x - rx, cy - ry * 0.56, x - rx * 0.6, top, x, top);
  c.closePath();
}

/** Herzform (Regrow). */
export function herz(c: Ctx, x: number, cy: number, rx: number, ry: number): void {
  const bot = cy + ry;
  c.beginPath();
  c.moveTo(x, bot);
  c.bezierCurveTo(x - rx * 0.35, bot - ry * 0.42, x - rx * 1.18, cy + ry * 0.22, x - rx * 1.16, cy - ry * 0.34);
  c.bezierCurveTo(x - rx * 1.14, cy - ry * 1.02, x - rx * 0.28, cy - ry * 1.16, x, cy - ry * 0.56);
  c.bezierCurveTo(x + rx * 0.28, cy - ry * 1.16, x + rx * 1.14, cy - ry * 1.02, x + rx * 1.16, cy - ry * 0.34);
  c.bezierCurveTo(x + rx * 1.18, cy + ry * 0.22, x + rx * 0.35, bot - ry * 0.42, x, bot);
  c.closePath();
}

/** Umriss: dunkler Ton der Ballonfarbe, damit der Rand weich und nicht schwarz wirkt. */
const rand = (col: string): string => mix(shade(col, -0.62), INK, 0.35);

/** Glänzende Gummihaut: heller Schein oben links, sattes Mittelfeld, dunkler Rand unten rechts. */
function gummi(c: Ctx, x: number, cy: number, rx: number, ry: number, col: string): CanvasGradient {
  const g = c.createRadialGradient(x - rx * 0.36, cy - ry * 0.42, rx * 0.05, x - rx * 0.05, cy - ry * 0.05, ry * 1.22);
  g.addColorStop(0, mix(col, "#FFFFFF", 0.62)); g.addColorStop(0.28, mix(col, "#FFFFFF", 0.16)); g.addColorStop(0.6, col); g.addColorStop(1, shade(col, -0.42));
  return g;
}

/** Glanz: großer weicher Fleck, kleiner heller Punkt und ein Lichtsaum unten rechts. */
function glanz(c: Ctx, x: number, cy: number, rx: number, ry: number, k: number): void {
  c.save();
  c.translate(x - rx * 0.4, cy - ry * 0.48); c.rotate(-0.62);
  ellipse(c, 0, 0, rx * 0.27, ry * 0.145); c.fillStyle = `rgba(255,255,255,${0.78 * k})`; c.fill();
  c.restore();
  ellipse(c, x - rx * 0.66, cy - ry * 0.12, rx * 0.07, ry * 0.075); c.fillStyle = `rgba(255,255,255,${0.6 * k})`; c.fill();
  c.beginPath(); c.ellipse(x, cy - ry * 0.05, rx * 0.84, ry * 0.8, 0, 0.18 * Math.PI, 0.42 * Math.PI);
  c.strokeStyle = `rgba(255,255,255,${0.3 * k})`; c.lineWidth = Math.max(1, rx * 0.09); c.lineCap = "round"; c.stroke();
}

// ---------- Muster und Materialien (im Ballon-Clip) ----------

const REGENBOGEN = ["#F0322E", "#FF9620", "#FFE02E", "#4CC93A", "#2C9CF0", "#8A4BE0"];

function muster(c: Ctx, m: string, x: number, cy: number, rx: number, ry: number, s: number, detail: boolean): void {
  switch (m) {
    case "zebra":
      c.fillStyle = "#1D1D24";
      for (let i = 0; i < 4; i++) {
        const y = cy - ry * 0.78 + i * ry * 0.45, h = ry * (0.24 - i * 0.02);
        for (const d of [-1, 1]) { // von beiden Seiten spitz zulaufende, geschwungene Streifen
          c.beginPath(); c.moveTo(x + d * rx * 1.2, y - h * 0.7);
          c.quadraticCurveTo(x + d * rx * 0.55, y + h * 0.2, x + d * rx * (i % 2 ? 0.02 : -0.16), y + h * 1.15);
          c.quadraticCurveTo(x + d * rx * 0.6, y + h * 1.15, x + d * rx * 1.2, y + h * 0.75); c.closePath(); c.fill();
        }
      }
      break;
    case "regenbogen": {
      const h = (ry * 2) / REGENBOGEN.length;
      REGENBOGEN.forEach((f, i) => {
        const y = cy - ry + i * h;
        c.beginPath(); c.moveTo(x - rx * 1.3, y + h * 0.35); c.quadraticCurveTo(x, y - h * 0.5, x + rx * 1.3, y + h * 0.35); c.lineTo(x + rx * 1.3, cy + ry * 1.2); c.lineTo(x - rx * 1.3, cy + ry * 1.2); c.closePath();
        c.fillStyle = f; c.fill();
      });
      const g = c.createRadialGradient(x - rx * 0.36, cy - ry * 0.42, rx * 0.05, x, cy, ry * 1.2);
      g.addColorStop(0, "rgba(255,255,255,.5)"); g.addColorStop(0.35, "rgba(255,255,255,.06)"); g.addColorStop(0.65, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(30,0,40,.42)");
      c.fillStyle = g; c.fillRect(x - rx * 1.3, cy - ry * 1.3, rx * 2.6, ry * 2.6);
      break;
    }
    case "blei": {
      // gebürstetes Metall: helle und dunkle Bahnen, eine Schweißnaht mit Nieten
      const g = c.createLinearGradient(x - rx, cy - ry * 0.4, x + rx, cy + ry * 0.4);
      for (const [k, f] of [[0, "#5C636B"], [0.18, "#9AA2AB"], [0.3, "#D6DCE2"], [0.42, "#8B939C"], [0.62, "#6D757E"], [0.78, "#A7AFB8"], [1, "#474D55"]] as const) g.addColorStop(k, f);
      c.fillStyle = g; c.fillRect(x - rx * 1.3, cy - ry * 1.3, rx * 2.6, ry * 2.6);
      c.beginPath(); c.moveTo(x + rx * 0.22, cy - ry); c.quadraticCurveTo(x + rx * 0.72, cy, x + rx * 0.2, cy + ry); stroke(c, "rgba(30,34,42,.55)", Math.max(1, s * 0.06));
      if (detail) for (let i = 0; i < 5; i++) { const k = -0.7 + i * 0.35; ellipse(c, x + rx * (0.58 - k * k * 0.36), cy + ry * k, s * 0.045, s * 0.045); c.fillStyle = "#E7EBEF"; c.fill(); stroke(c, "rgba(30,34,42,.6)", 0.8); }
      break;
    }
    case "keramik":
      // Tonringe wie von der Töpferscheibe
      for (let i = 0; i < 6; i++) { const y = cy - ry * 0.72 + i * ry * 0.3; c.beginPath(); c.moveTo(x - rx * 1.1, y - ry * 0.05); c.quadraticCurveTo(x, y + ry * 0.13, x + rx * 1.1, y - ry * 0.05); stroke(c, i % 2 ? "rgba(255,214,160,.28)" : "rgba(92,38,10,.3)", Math.max(1, s * 0.07)); }
      break;
  }
}

/** Farbenblind-Modus: ein Zeichen je einfarbigem Ballon. */
function zeichen(c: Ctx, id: string, x: number, cy: number, rx: number, ry: number, col: string, s: number): void {
  const w = s * 0.15, hell = "#FFFFFF";
  c.strokeStyle = c.fillStyle = hell; c.lineWidth = w; c.lineCap = "round";
  switch (id) {
    case "blau": c.beginPath(); c.moveTo(x - rx, cy); c.lineTo(x + rx, cy); c.stroke(); break;
    case "gruen": for (const [px, py] of [[-0.4, -0.3], [0.4, -0.3], [0, 0.2]]) { ellipse(c, x + px * rx, cy + py * ry, w, w); c.fill(); } break;
    case "gelb": c.strokeStyle = INK; for (const k of [-0.4, 0.4]) { c.beginPath(); c.moveTo(x + k * rx, cy - ry); c.lineTo(x + k * rx, cy + ry); c.stroke(); } break;
    case "pink": c.beginPath(); for (let i = 0; i <= 6; i++) c[i ? "lineTo" : "moveTo"](x - rx + (i * rx) / 3, cy + (i % 2 ? -1 : 1) * ry * 0.16); c.stroke(); break;
    case "lila": c.beginPath(); c.moveTo(x - rx * 0.4, cy - ry * 0.4); c.lineTo(x + rx * 0.4, cy + ry * 0.4); c.moveTo(x + rx * 0.4, cy - ry * 0.4); c.lineTo(x - rx * 0.4, cy + ry * 0.4); c.stroke(); break;
  }
  void col;
}

/** Tarnflecken in dunkleren Tönen der Ballonfarbe. */
function flecken(c: Ctx, x: number, cy: number, rx: number, ry: number, col: string): void {
  const dunkel = col === "#2B2B33" ? ["#4E5160", "#15151A"] : [shade(col, -0.34), shade(col, -0.55)];
  const F: [number, number, number, number, number, number][] = [
    [-0.55, -0.5, 0.42, 0.24, 0.4, 0], [0.5, -0.62, 0.36, 0.2, -0.5, 1], [0.1, -0.14, 0.4, 0.22, 0.2, 0], [-0.72, 0.16, 0.3, 0.2, -0.3, 1],
    [0.76, 0.02, 0.28, 0.26, 0.6, 0], [-0.2, 0.42, 0.36, 0.18, 0.5, 1], [0.38, 0.5, 0.26, 0.18, -0.4, 0], [-0.08, -0.86, 0.28, 0.14, 0, 1],
  ];
  for (const [px, py, w, h, r, k] of F) {
    c.save(); c.translate(x + px * rx, cy + py * ry); c.rotate(r); c.scale(w * rx, h * ry);
    c.beginPath(); c.moveTo(-1, 0);
    c.bezierCurveTo(-1.1, -0.9, -0.3, -1.1, 0, -0.65); c.bezierCurveTo(0.35, -1.2, 1.15, -0.7, 1, 0); c.bezierCurveTo(1.15, 0.8, 0.45, 1.15, 0.1, 0.7); c.bezierCurveTo(-0.35, 1.2, -1.05, 0.8, -1, 0);
    c.closePath(); c.fillStyle = alpha(dunkel[k], 0.92); c.fill(); c.restore();
  }
}

/** Risse in der Tonschale: Stufe 1 feine, Stufe 2 viele, Stufe 3 mit herausgebrochenen Scherben. */
function risse(c: Ctx, stufe: number, x: number, cy: number, rx: number, ry: number, s: number): void {
  const L: [number, number, number, number][] = [[-0.5, -0.55, 0.9, 4], [0.45, -0.3, 2.3, 4], [0.05, 0.3, -0.4, 3], [0.2, -0.78, 1.6, 4], [-0.68, 0.12, 0.2, 4], [0.3, 0.55, 2.9, 3], [-0.1, -0.2, 1.9, 5]];
  if (stufe >= 3) for (const [px, py, r] of [[0.36, -0.12, 0.34], [-0.42, 0.3, 0.28], [-0.1, -0.68, 0.24]]) {
    const X = x + px * rx, Y = cy + py * ry, R = r * rx;
    polygon(c, [X - R, Y - R * 0.2, X - R * 0.2, Y - R * 0.85, X + R * 0.8, Y - R * 0.5, X + R, Y + R * 0.35, X + R * 0.1, Y + R * 0.9, X - R * 0.7, Y + R * 0.6]);
    c.fillStyle = "#4A1D0B"; c.fill(); stroke(c, "#F0B27A", Math.max(1, s * 0.05));
  }
  for (const [px, py, w0, n] of L.slice(0, stufe === 1 ? 3 : stufe === 2 ? 5 : 7)) {
    let X = x + px * rx, Y = cy + py * ry, w = w0;
    c.beginPath(); c.moveTo(X, Y);
    for (let i = 0; i < n; i++) { w += i % 2 ? 0.75 : -0.7; X += Math.cos(w) * s * 0.2; Y += Math.sin(w) * s * 0.2; c.lineTo(X, Y); }
    stroke(c, "#3E1707", Math.max(1.2, s * 0.075)); stroke(c, "rgba(255,200,140,.25)", Math.max(0.6, s * 0.025));
  }
}

/** Fortified: zwei gewölbte Metallbänder und ein Längsband mit Nieten. */
function baender(c: Ctx, x: number, cy: number, rx: number, ry: number, s: number, detail: boolean): void {
  const metall = c.createLinearGradient(x - rx, 0, x + rx, 0);
  for (const [k, f] of [[0, "#59616B"], [0.25, "#E8EDF2"], [0.5, "#A3ACB6"], [0.75, "#C9D0D7"], [1, "#4B525B"]] as const) metall.addColorStop(k, f);
  const band = (y: number, w: number): void => {
    c.beginPath(); c.moveTo(x - rx * 1.2, y - ry * 0.06); c.quadraticCurveTo(x, y + ry * 0.16, x + rx * 1.2, y - ry * 0.06); c.lineTo(x + rx * 1.2, y - ry * 0.06 + w); c.quadraticCurveTo(x, y + ry * 0.16 + w, x - rx * 1.2, y - ry * 0.06 + w); c.closePath();
    c.fillStyle = metall; c.fill(); stroke(c, "#2A2F3A", Math.max(1, s * 0.055));
  };
  const w = ry * 0.27;
  c.fillStyle = "#8F98A3"; c.fillRect(x - rx * 0.13, cy - ry * 1.1, rx * 0.26, ry * 2.2);
  c.strokeStyle = "#2A2F3A"; c.lineWidth = Math.max(1, s * 0.05); c.strokeRect(x - rx * 0.13, cy - ry * 1.1, rx * 0.26, ry * 2.2);
  band(cy - ry * 0.52, w); band(cy + ry * 0.2, w);
  if (detail) for (const y of [cy - ry * 0.52, cy + ry * 0.2]) for (const k of [-0.7, 0, 0.7]) { ellipse(c, x + k * rx, y + w * 0.5 + ry * 0.05 * (1 - k * k), s * 0.05, s * 0.05); c.fillStyle = "#FFFFFF"; c.fill(); stroke(c, "#2A2F3A", 0.8); }
}

function funkeln(c: Ctx, x: number, y: number, r: number): void {
  c.beginPath();
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, q = i % 2 ? r * 0.22 : r; c[i ? "lineTo" : "moveTo"](x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.closePath(); c.fillStyle = "#FFFFFF"; c.fill();
}

// ---------- Ein ganzer Ballon ----------

/** Zeichnet einen Ballon. */
export function drawBalloon(c: Ctx, L: EnemyLook, o: DrawOpts = {}): void {
  c.lineJoin = "round"; c.lineCap = "round";
  switch (L.form) {
    case "gestein": gestein(c, L, o); return;
    case "diamant": diamant(c, L, o); return;
    case "seele": seele(c, L); return;
    case "grabstein": grabstein(c, L, o); return;
  }
  const { s, rx, ry, knot, cy } = balloonGeom(L), mods = o.mods ?? 0, detail = o.detail !== false;
  const col = mods & MOD.super && L.muster === "keramik" ? "#A9471B" : L.color;
  const form = mods & MOD.regen ? herz : pear, r = rand(col), lw = Math.max(1.8, Math.min(4, s * 0.105));
  // Knoten
  polygon(c, [-s * 0.13, knot + s * 0.15, s * 0.13, knot + s * 0.15, 0, knot - s * 0.07]);
  c.fillStyle = shade(col, -0.16); c.fill(); stroke(c, r, lw * 0.7);
  form(c, 0, cy, rx, ry); c.fillStyle = gummi(c, 0, cy, rx, ry, col); c.fill();
  c.save(); form(c, 0, cy, rx, ry); c.clip();
  if (L.muster) muster(c, L.muster, 0, cy, rx, ry, s, detail);
  else if (o.cb) zeichen(c, L.id, 0, cy, rx, ry, col, s);
  if (mods & MOD.camo) flecken(c, 0, cy, rx, ry, L.muster === "zebra" ? "#8E95A3" : L.muster === "regenbogen" ? "#6B4B8E" : col);
  if (mods & MOD.fort) baender(c, 0, cy, rx, ry, s, detail);
  if (o.dmg && L.muster === "keramik") risse(c, o.dmg, 0, cy, rx, ry, s);
  c.restore();
  form(c, 0, cy, rx, ry); stroke(c, r, lw);
  glanz(c, 0, cy, rx, ry, L.muster === "keramik" ? 0.62 : 1);
  if (L.form === "gold") { funkeln(c, rx * 0.5, cy - ry * 0.55, s * 0.24); funkeln(c, -rx * 0.2, cy + ry * 0.4, s * 0.15); }
}

/** Gesteinsballon: runder Brocken aus kantigen Platten, gelbe Glutadern. */
function gestein(c: Ctx, L: EnemyLook, o: DrawOpts): void {
  const { s, rx, ry, cy } = balloonGeom(L), P: number[] = [], n = 11;
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 - 0.3, k = [1, 0.93, 1.04, 0.95, 1.02, 0.9, 1.03, 0.96, 1, 0.92, 1.05][i]; P.push(Math.cos(a) * rx * k, cy + Math.sin(a) * ry * 0.95 * k); }
  polygon(c, P); c.fillStyle = gummi(c, 0, cy, rx, ry, L.color); c.fill();
  c.save(); polygon(c, P); c.clip();
  for (const [a, b, d, e, f] of [[-0.9, -0.5, 0.1, -0.9, 0], [-0.1, -0.5, 0.9, -0.45, 1], [-0.95, 0.1, -0.1, -0.1, 1], [0, 0, 0.9, 0.25, 0], [-0.6, 0.5, 0.35, 0.55, 0]] as const) {
    polygon(c, [a * rx, cy + b * ry, ((a + d) / 2) * rx, cy + (Math.min(b, e) - 0.2) * ry, d * rx, cy + e * ry, (d - 0.1) * rx, cy + (e + 0.36) * ry, (a + 0.2) * rx, cy + (b + 0.42) * ry]);
    c.fillStyle = f ? "rgba(255,225,180,.2)" : "rgba(40,20,5,.24)"; c.fill(); stroke(c, "rgba(48,27,12,.7)", Math.max(1, s * 0.05));
  }
  if (o.dmg) for (const [px, py] of [[-0.3, -0.3], [0.35, 0.2]]) { c.beginPath(); c.moveTo(px * rx, cy + py * ry); c.lineTo((px + 0.24) * rx, cy + (py + 0.22) * ry); c.lineTo((px + 0.1) * rx, cy + (py + 0.5) * ry); stroke(c, "#FFB03A", Math.max(1.4, s * 0.08)); }
  c.restore();
  polygon(c, P); stroke(c, rand(L.color), Math.max(2, s * 0.11));
}

/** Diamantballon: geschliffener Kristall mit Facetten. */
function diamant(c: Ctx, L: EnemyLook, o: DrawOpts): void {
  const { s, rx, ry, cy } = balloonGeom(L), t = cy - ry * 0.92, m = cy - ry * 0.3, b = cy + ry * 0.95;
  const F: [number[], string][] = [
    [[-rx * 0.55, t, 0, t, -rx * 0.42, m], "#E9FCFF"], [[0, t, rx * 0.55, t, rx * 0.42, m], "#A9ECF8"], [[0, t, -rx * 0.42, m, rx * 0.42, m], "#CFF7FF"],
    [[-rx * 0.55, t, -rx, m, -rx * 0.42, m], "#B8F1FB"], [[rx * 0.55, t, rx, m, rx * 0.42, m], "#6FD3EA"],
    [[-rx, m, -rx * 0.42, m, 0, b], "#7ADCF0"], [[-rx * 0.42, m, rx * 0.42, m, 0, b], "#B4F0FB"], [[rx * 0.42, m, rx, m, 0, b], "#3FB4D6"],
  ];
  for (const [p, f] of F) { polygon(c, p); c.fillStyle = f; c.fill(); stroke(c, "rgba(255,255,255,.65)", Math.max(0.8, s * 0.035)); }
  if (o.dmg) { c.beginPath(); c.moveTo(-rx * 0.2, m - ry * 0.2); c.lineTo(rx * 0.05, cy); c.lineTo(-rx * 0.1, cy + ry * 0.35); c.moveTo(rx * 0.05, cy); c.lineTo(rx * 0.36, cy + ry * 0.08); stroke(c, "#17617A", Math.max(1.2, s * 0.06)); }
  polygon(c, [-rx * 0.55, t, rx * 0.55, t, rx, m, 0, b, -rx, m]); stroke(c, "#155C78", Math.max(2, s * 0.1));
  funkeln(c, -rx * 0.5, t + ry * 0.24, s * 0.26); funkeln(c, rx * 0.62, cy + ry * 0.1, s * 0.16);
}

/** Seele: schwebender Geisterschein mit drei Zipfeln. */
function seele(c: Ctx, L: EnemyLook): void {
  const { s, rx, ry, cy } = balloonGeom(L);
  const schein = c.createRadialGradient(0, cy, rx * 0.2, 0, cy, rx * 1.35);
  schein.addColorStop(0, "rgba(180,255,214,.65)"); schein.addColorStop(1, "rgba(90,230,160,0)");
  c.fillStyle = schein; c.fillRect(-rx * 1.4, cy - ry * 1.4, rx * 2.8, ry * 2.8);
  c.beginPath(); c.moveTo(-rx * 0.8, cy + ry * 0.7);
  c.bezierCurveTo(-rx * 0.95, cy - ry * 0.4, -rx * 0.6, cy - ry * 0.95, 0, cy - ry * 0.95); c.bezierCurveTo(rx * 0.6, cy - ry * 0.95, rx * 0.95, cy - ry * 0.4, rx * 0.8, cy + ry * 0.7);
  c.quadraticCurveTo(rx * 0.6, cy + ry * 1.05, rx * 0.42, cy + ry * 0.68); c.quadraticCurveTo(rx * 0.16, cy + ry * 1.15, 0, cy + ry * 0.72); c.quadraticCurveTo(-rx * 0.2, cy + ry * 1.15, -rx * 0.42, cy + ry * 0.68); c.quadraticCurveTo(-rx * 0.62, cy + ry * 1.05, -rx * 0.8, cy + ry * 0.7);
  c.closePath(); c.fillStyle = gummi(c, 0, cy, rx, ry, L.color); c.globalAlpha = 0.9; c.fill(); c.globalAlpha = 1; stroke(c, "#1D7A54", Math.max(1.6, s * 0.08));
  for (const d of [-1, 1]) { ellipse(c, d * rx * 0.3, cy - ry * 0.2, rx * 0.15, ry * 0.21); c.fillStyle = "#124D38"; c.fill(); ellipse(c, d * rx * 0.3 - rx * 0.04, cy - ry * 0.28, rx * 0.05, ry * 0.06); c.fillStyle = "#FFFFFF"; c.fill(); }
}

/** Grabstein von Lych: verwitterte Platte mit Ballonzeichen und grünem Schein. */
function grabstein(c: Ctx, L: EnemyLook, o: DrawOpts): void {
  const { s, rx, ry, knot, cy } = balloonGeom(L), u = knot, h = ry * 1.75, w = rx * 0.86;
  ellipse(c, 0, u, rx * 1.15, ry * 0.26); c.fillStyle = "#5B4632"; c.fill(); stroke(c, "#33251A", Math.max(1.4, s * 0.07));
  const platte = (): void => { c.beginPath(); c.moveTo(-w, u); c.lineTo(-w, u - h * 0.55); c.bezierCurveTo(-w, u - h * 1.08, w, u - h * 1.08, w, u - h * 0.55); c.lineTo(w, u); c.closePath(); };
  platte(); const g = c.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, shade(L.color, 0.3)); g.addColorStop(0.5, L.color); g.addColorStop(1, shade(L.color, -0.35)); c.fillStyle = g; c.fill(); stroke(c, "#2B2F3D", Math.max(2, s * 0.1));
  pear(c, 0, cy - ry * 0.08, rx * 0.34, ry * 0.4); c.fillStyle = "#7BFFB4"; c.fill(); stroke(c, "#1D7A54", Math.max(1.2, s * 0.06));
  c.beginPath(); c.moveTo(-rx * 0.16, cy - ry * 0.18); c.lineTo(rx * 0.16, cy + ry * 0.1); c.moveTo(rx * 0.16, cy - ry * 0.18); c.lineTo(-rx * 0.16, cy + ry * 0.1); stroke(c, "#124D38", Math.max(1.4, s * 0.08));
  c.beginPath(); c.moveTo(-w * 0.95, u - h * 0.3); c.lineTo(-w * 0.6, u - h * 0.22); c.lineTo(-w * 0.62, u - h * 0.06); if (o.dmg) { c.moveTo(w * 0.9, u - h * 0.62); c.lineTo(w * 0.45, u - h * 0.5); c.lineTo(w * 0.55, u - h * 0.26); c.lineTo(w * 0.2, u - h * 0.1); } stroke(c, "#3A3F50", Math.max(1.2, s * 0.06));
}

/** Kleiner Ballon in Farbe und Muster mit seinen Zusätzen (Rundenvorschau, Schichtenleiter). */
export function drawBalloonChip(c: Ctx, L: EnemyLook, px: number, o: DrawOpts = {}): void {
  const b = balloonIconBox(L), k = (px * 0.94) / Math.max(b.w * (o.mods && o.mods & MOD.regen ? 0.96 : 0.8), b.h);
  c.setTransform(k, 0, 0, k, px / 2, (px - b.h * k) / 2 + b.oy * k);
  drawBalloon(c, L, { ...o, icon: true, detail: false });
}

/** Vernietete Metallplatte (Luftschiffe mit Fortified). */
export function platte(c: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  rrect(c, x, y, w, h, r);
  const g = c.createLinearGradient(0, y, 0, y + h);
  for (const [k, f] of [[0, "#59616B"], [0.3, "#C3CAD2"], [0.5, "#EEF2F5"], [0.7, "#B7BFC8"], [1, "#4B525B"]] as const) g.addColorStop(k, f);
  c.fillStyle = g; c.fill(); stroke(c, "#2A2F3A", Math.max(1.2, w * 0.05));
}

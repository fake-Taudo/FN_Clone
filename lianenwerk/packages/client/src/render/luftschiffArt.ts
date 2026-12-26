// Luftschiffe und Bosse: von schräg oben gesehen, die Nase zeigt nach rechts, der Renderer dreht sie mit dem Weg. Jedes hat
// eine eigene Farbe und Silhouette und zeigt drei Schadensstufen; Fortified legt Panzerplatten an. Das Sprite enthält alles
// Feste; Propeller, Flammen, Bohrer, Wind und Schilde zeichnet luftschiffLive() jedes Frame darüber.
// Ursprung = Punkt auf der Wegmitte; die Rumpfmitte schwebt G.cy darüber (das Sprite selbst liegt um 0).
import { CELL, INK, alpha, ellipse, mix, polygon, rrect, shade, type Ctx } from "./art";
import { MOD, platte, type DrawOpts, type EnemyLook } from "./balloonArt";

/** Maße (Welt-Pixel): Länge, halbe Breite, Rumpfmitte über dem Boden. */
export interface ZepG { len: number; hh: number; cy: number; s: number }

/** Halbe Breite je Länge. */
const BREITE: Record<string, number> = { moab: 0.215, bfb: 0.225, zomg: 0.23, ddt: 0.17, bad: 0.2, bloonarius: 0.27, lych: 0.19, vortex: 0.185, dreadbloon: 0.21, phayze: 0.215, blastapopoulos: 0.225, diamondback: 0.2, glied: 0.36 };

export function luftschiffGeom(L: EnemyLook): ZepG {
  const len = (L.form === "glied" ? 1.7 : L.form === "diamondback" ? 2.7 : (L.laenge ?? 2)) * CELL;
  return { len, hh: len * (BREITE[L.form] ?? 0.2), cy: -CELL * 0.14, s: L.size };
}

/** Halbe Kantenlänge des quadratischen Sprite-Rahmens (Anbauten eingeschlossen). */
export function luftschiffBox(L: EnemyLook): { w: number; h: number; ox: number; oy: number } {
  const G = luftschiffGeom(L), w = Math.ceil(G.len * 1.55), h = Math.ceil(G.hh * 4.6);
  return { w, h, ox: w / 2, oy: h / 2 };
}

/** Körpermitte über dem Bodenpunkt (Info-Blase, Treffer, Fetzen). */
export const luftschiffLift = (L: EnemyLook): number => -luftschiffGeom(L).cy;

const line = (c: Ctx, col: string, w: number): void => { c.strokeStyle = col; c.lineWidth = w; c.lineJoin = "round"; c.lineCap = "round"; c.stroke(); };
const fuell = (c: Ctx, f: string | CanvasGradient, rand?: string, w = 2): void => { c.fillStyle = f; c.fill(); if (rand) line(c, rand, w); };
const rand = (col: string): string => mix(shade(col, -0.62), INK, 0.4);

/** Rumpf: Nase rund (n groß) oder spitz, Heck schmal zulaufend. */
function rumpf(c: Ctx, G: ZepG, n = 0.66, h = 0.4, y = 0, k = 1): void {
  const { len: L } = G, H = G.hh * k, x = L / 2;
  c.beginPath(); c.moveTo(-x, y);
  c.bezierCurveTo(-x, y - H * h, -L * 0.24, y - H, L * 0.05, y - H); c.bezierCurveTo(L * 0.3, y - H, x, y - H * n, x, y);
  c.bezierCurveTo(x, y + H * n, L * 0.3, y + H, L * 0.05, y + H); c.bezierCurveTo(-L * 0.24, y + H, -x, y + H * h, -x, y);
  c.closePath();
}
/** Rundung quer zur Fahrt: hell auf dem Rücken, dunkel an den Seiten. */
function wolbung(c: Ctx, y: number, H: number, col: string): CanvasGradient {
  const g = c.createLinearGradient(0, y - H, 0, y + H);
  g.addColorStop(0, shade(col, -0.34)); g.addColorStop(0.2, col); g.addColorStop(0.4, mix(col, "#FFFFFF", 0.42)); g.addColorStop(0.55, mix(col, "#FFFFFF", 0.12)); g.addColorStop(0.8, shade(col, -0.16)); g.addColorStop(1, shade(col, -0.5));
  return g;
}
const DUNKEL = (c: Ctx, H: number): CanvasGradient => { const g = c.createLinearGradient(0, -H, 0, H); g.addColorStop(0, "rgba(10,10,30,.36)"); g.addColorStop(0.3, "rgba(255,255,255,.16)"); g.addColorStop(0.55, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(10,10,30,.5)"); return g; };

/** Nähte: Längsbahnen und Spanten. */
function naehte(c: Ctx, G: ZepG, col: string, spanten: number[]): void {
  const { len: L, hh: H, s } = G;
  c.strokeStyle = alpha(shade(col, -0.55), 0.5); c.lineWidth = Math.max(1, s * 0.03);
  for (const k of [-0.62, 0, 0.62]) { c.beginPath(); c.moveTo(-L / 2, 0); c.bezierCurveTo(-L * 0.3, H * k, L * 0.25, H * k * 1.1, L / 2, 0); c.stroke(); }
  for (const x of spanten) { c.beginPath(); c.moveTo(x * L, -H * 1.05); c.quadraticCurveTo(x * L + L * 0.045, 0, x * L, H * 1.05); c.stroke(); }
}
/** Farbige Kappe an der Nase ab x. */
function nase(c: Ctx, G: ZepG, x: number, col: string, w = 0): void {
  const { len: L, hh: H } = G;
  c.beginPath(); c.moveTo(x * L, -H * 1.1); c.quadraticCurveTo(x * L + L * 0.055, 0, x * L, H * 1.1); c.lineTo(L * 0.6, H * 1.1); c.lineTo(L * 0.6, -H * 1.1); c.closePath();
  fuell(c, wolbung(c, 0, H * 0.8, col), w ? rand(col) : undefined, w);
}
/** Querband. */
function band(c: Ctx, G: ZepG, x: number, b: number, col: string): void {
  const { len: L, hh: H } = G, z = L * 0.045;
  c.beginPath(); c.moveTo(x * L, -H * 1.1); c.quadraticCurveTo(x * L + z, 0, x * L, H * 1.1); c.lineTo((x + b) * L, H * 1.1); c.quadraticCurveTo((x + b) * L + z, 0, (x + b) * L, -H * 1.1); c.closePath();
  c.fillStyle = col; c.fill();
}
/** Seitenleitwerk (oben und unten gespiegelt) und Rückenflosse. */
function flossen(c: Ctx, G: ZepG, col: string, o: { vorn?: number; hinten?: number; weit?: number; kraus?: boolean; ruecken?: boolean } = {}): void {
  const { len: L, hh: H, s } = G, a = o.vorn ?? -0.24, b = o.hinten ?? -0.58, w = o.weit ?? 1.6;
  for (const d of [-1, 1]) {
    c.beginPath(); c.moveTo(a * L, d * H * 0.72); c.quadraticCurveTo((a + b) * 0.5 * L, d * H * w * 0.86, (b + 0.06) * L, d * H * w);
    if (o.kraus) { c.lineTo((b - 0.02) * L, d * H * w * 0.86); c.lineTo((b + 0.05) * L, d * H * w * 0.72); c.lineTo((b - 0.03) * L, d * H * w * 0.55); c.lineTo((b + 0.05) * L, d * H * w * 0.4); }
    else c.quadraticCurveTo(b * L, d * H * w * 0.9, b * L, d * H * w * 0.62);
    c.lineTo(-0.47 * L, d * H * 0.16); c.closePath();
    fuell(c, d < 0 ? shade(col, 0.08) : shade(col, -0.24), rand(col), Math.max(2, s * 0.075));
  }
  void o.ruecken;
}
function ruecken(c: Ctx, G: ZepG, col: string, von = -0.2, bis = -0.6): void {
  const { len: L, hh: H, s } = G;
  c.beginPath(); c.moveTo(von * L, 0); c.quadraticCurveTo((von + bis) * 0.5 * L, -H * 0.22, bis * L, -H * 0.13); c.lineTo(bis * L, H * 0.09); c.quadraticCurveTo((von + bis) * 0.5 * L, H * 0.1, von * L, 0); c.closePath();
  fuell(c, mix(col, "#FFFFFF", 0.16), rand(col), Math.max(1.6, s * 0.06));
}
/** Triebwerksgondeln an den Seiten. */
function gondeln(c: Ctx, G: ZepG, x: number, col: string, k = 1): void {
  const { len: L, hh: H, s } = G;
  for (const d of [-1, 1]) {
    c.beginPath(); c.moveTo(x * L - L * 0.02, d * H * 0.7); c.lineTo(x * L + L * 0.04, d * H * 1.22); line(c, rand(col), Math.max(3, s * 0.13));
    c.beginPath(); c.ellipse(x * L, d * H * 1.24, L * 0.085 * k, H * 0.2 * k, 0, 0, Math.PI * 2); fuell(c, wolbung(c, d * H * 1.24, H * 0.2 * k, col), rand(col), Math.max(1.8, s * 0.065));
  }
}
function niete(c: Ctx, x: number, y: number, r: number): void { ellipse(c, x, y, r, r); fuell(c, "#F4F7FA", "#2A2F3A", Math.max(0.7, r * 0.35)); }

// ---------- Schaden, Panzer, Untote ----------

/** Beulen und Flicken (1), aufgerissene Hülle (2), Ruß und große Löcher (3). Im Rumpf-Clip. */
function schaden(c: Ctx, G: ZepG, stufe: number, col: string): void {
  const { len: L, hh: H, s } = G;
  const loch = (x: number, y: number, r: number): void => {
    const X = x * L, Y = y * H, R = r * H;
    ellipse(c, X, Y, R * 1.6, R * 1.35); c.fillStyle = "rgba(25,18,24,.3)"; c.fill();
    const p = [X - R, Y - R * 0.3, X - R * 0.45, Y - R * 0.95, X + R * 0.2, Y - R * 0.6, X + R * 0.95, Y - R * 0.75, X + R * 0.8, Y + R * 0.1, X + R * 1.1, Y + R * 0.6, X + R * 0.1, Y + R * 0.95, X - R * 0.7, Y + R * 0.7];
    polygon(c, p); c.fillStyle = "#1E1C28"; c.fill(); c.save(); c.clip();
    c.beginPath(); for (const k of [-0.5, 0.1, 0.7]) { c.moveTo(X + k * R, Y - R); c.lineTo(X + k * R + R * 0.25, Y + R); } c.moveTo(X - R, Y); c.lineTo(X + R, Y + R * 0.1); line(c, "#8D99AE", Math.max(1.2, s * 0.05));
    c.restore(); polygon(c, p); line(c, mix(col, "#FFFFFF", 0.35), Math.max(1.2, s * 0.045));
  };
  const flick = (x: number, y: number, w: number): void => {
    c.save(); c.translate(x * L, y * H); c.rotate(w); const a = H * 0.44, b = H * 0.32;
    rrect(c, -a / 2, -b / 2, a, b, b * 0.16); fuell(c, mix(col, "#F2E3C6", 0.62), rand(col), Math.max(1, s * 0.035));
    c.setLineDash([3, 2.4]); rrect(c, -a / 2 + 2.4, -b / 2 + 2.4, a - 4.8, b - 4.8, b * 0.1); line(c, alpha(INK, 0.55), 1); c.setLineDash([]); c.restore();
  };
  for (const [x, y] of [[0.26, 0.42], [-0.06, -0.62], [-0.32, 0.2]]) { c.beginPath(); c.arc(x * L, y * H, H * 0.2, 0.4, Math.PI - 0.2); line(c, "rgba(20,16,30,.4)", Math.max(1.4, s * 0.05)); }
  flick(0.1, -0.42, 0.3); if (stufe >= 2) { flick(-0.3, -0.24, -0.35); flick(0.24, 0.3, 0.2); }
  if (stufe >= 2) loch(-0.12, 0.42, 0.34);
  if (stufe >= 3) { loch(0.17, -0.56, 0.3); loch(-0.33, 0.12, 0.26); for (const [x, y, r] of [[0, 0, 0.5], [0.32, 0.1, 0.36], [-0.2, -0.6, 0.4]]) { ellipse(c, x * L, y * H, r * H * 1.3, r * H * 0.8); c.fillStyle = "rgba(20,14,18,.2)"; c.fill(); } }
}

/** Fortified: Panzerplatten quer über den Rumpf und eine Stahlkappe an der Nase (im Clip). */
function panzer(c: Ctx, G: ZepG, xs: number[]): void {
  const { len: L, hh: H, s } = G, b = L * 0.075;
  for (const x of xs) {
    c.save(); c.translate(x * L, 0); platte(c, -b / 2, -H * 1.02, b, H * 2.04, 2); c.restore();
    for (const y of [-0.72, -0.3, 0.3, 0.72]) niete(c, x * L, y * H, Math.max(1.4, s * 0.035));
  }
  const x = 0.385 * L; c.beginPath(); c.moveTo(x, -H); c.quadraticCurveTo(x + L * 0.05, 0, x, H); c.lineTo(L * 0.6, H); c.lineTo(L * 0.6, -H); c.closePath();
  const g = c.createLinearGradient(0, -H * 0.8, 0, H * 0.8); for (const [k, f] of [[0, "#59616B"], [0.3, "#C3CAD2"], [0.48, "#F4F7FA"], [0.7, "#A8B0BA"], [1, "#4B525B"]] as const) g.addColorStop(k, f);
  fuell(c, g, "#2A2F3A", Math.max(1.4, s * 0.05)); for (const y of [-0.42, 0, 0.42]) niete(c, x + L * 0.04 * (1 - Math.abs(y)) + L * 0.018, y * H, Math.max(1.4, s * 0.035));
}
/** Nähte quer über die Haut eines Zombie-Luftschiffs. */
function stiche(c: Ctx, G: ZepG): void {
  const { len: L, hh: H, s } = G;
  for (const [x, y, w, r] of [[0.12, -0.2, 0.26, 0.4], [-0.2, 0.36, 0.24, -0.5], [-0.05, -0.62, 0.2, 0.1]]) {
    c.save(); c.translate(x * L, y * H); c.rotate(r); c.beginPath(); c.moveTo(-w * L * 0.5, 0); c.lineTo(w * L * 0.5, 0);
    for (let i = -3; i <= 3; i++) { c.moveTo((i * w * L) / 7, -H * 0.1); c.lineTo((i * w * L) / 7 + 2, H * 0.1); } line(c, "#26331F", Math.max(1.4, s * 0.05)); c.restore();
  }
}

/** Auge mit Lid, blickt nach vorn. */
function auge(c: Ctx, x: number, y: number, r: number, weiss: string, iris: string, boese = 0): void {
  ellipse(c, x, y, r * 1.25, r * 1.25); c.fillStyle = INK; c.fill();
  ellipse(c, x, y, r, r); c.fillStyle = weiss; c.fill();
  ellipse(c, x + r * 0.28, y, r * 0.58, r * 0.58); c.fillStyle = iris; c.fill();
  ellipse(c, x + r * 0.4, y, r * 0.22, r * 0.46); c.fillStyle = "#0E0E18"; c.fill();
  ellipse(c, x + r * 0.1, y - r * 0.34, r * 0.17, r * 0.17); c.fillStyle = "#FFFFFF"; c.fill();
  if (boese) { c.save(); ellipse(c, x, y, r * 1.1, r * 1.1); c.clip(); c.beginPath(); c.moveTo(x - r * 1.3, y - boese * r * 1.4); c.lineTo(x + r * 1.4, y - boese * r * 1.4); c.lineTo(x + r * 1.4, y - boese * r * 0.18); c.lineTo(x - r * 1.3, y - boese * r * 0.82); c.closePath(); c.fillStyle = INK; c.fill(); c.restore(); }
}

/** Totenkopf der ZOMG: Kiefer zeigt zur Nase. Mit Schaden: Riss und Pflaster. */
function totenkopf(c: Ctx, x: number, r: number, dmg: number): void {
  c.save(); c.translate(x, 0); c.rotate(-Math.PI / 2);
  c.beginPath(); c.moveTo(-r * 0.5, r * 0.42); c.bezierCurveTo(-r * 1.15, r * 0.3, -r * 1.12, -r * 0.95, 0, -r); c.bezierCurveTo(r * 1.12, -r * 0.95, r * 1.15, r * 0.3, r * 0.5, r * 0.42); c.lineTo(r * 0.44, r * 0.92); c.quadraticCurveTo(0, r * 1.08, -r * 0.44, r * 0.92); c.closePath();
  const g = c.createRadialGradient(-r * 0.3, -r * 0.5, r * 0.1, 0, 0, r * 1.2); g.addColorStop(0, "#FFFFFF"); g.addColorStop(0.7, "#F1EEDF"); g.addColorStop(1, "#C9C3A9"); fuell(c, g, "#1C2B18", Math.max(2, r * 0.1));
  for (const d of [-1, 1]) { c.beginPath(); c.ellipse(d * r * 0.4, -r * 0.12, r * 0.27, r * 0.32, d * 0.25, 0, Math.PI * 2); c.fillStyle = "#1A1F1A"; c.fill(); }
  polygon(c, [-r * 0.12, r * 0.36, 0, r * 0.12, r * 0.12, r * 0.36]); c.fillStyle = "#1A1F1A"; c.fill();
  c.beginPath(); for (const k of [-0.22, 0, 0.22]) { c.moveTo(k * r, r * 0.54); c.lineTo(k * r, r * 0.94); } line(c, "#1C2B18", Math.max(1.2, r * 0.07));
  if (dmg >= 1) { c.beginPath(); c.moveTo(r * 0.2, -r * 0.98); c.lineTo(r * 0.06, -r * 0.68); c.lineTo(r * 0.28, -r * 0.5); c.lineTo(r * 0.1, -r * 0.3); if (dmg >= 3) { c.moveTo(-r * 0.7, -r * 0.6); c.lineTo(-r * 0.45, -r * 0.5); c.lineTo(-r * 0.5, -r * 0.3); } line(c, "#1C2B18", Math.max(1.4, r * 0.08)); }
  if (dmg >= 2) for (const w of [0.75, -0.75]) { c.save(); c.translate(-r * 0.46, -r * 0.62); c.rotate(w); rrect(c, -r * 0.34, -r * 0.12, r * 0.68, r * 0.24, r * 0.12); fuell(c, "#F0B98A", "#8A5A34", Math.max(1, r * 0.05)); c.restore(); }
  c.restore();
}

function kristall(c: Ctx, x: number, y: number, r: number, w: number): void {
  c.save(); c.translate(x, y); c.rotate(w);
  polygon(c, [-r * 0.5, 0, 0, -r, r * 0.5, 0, 0, r * 0.55]); fuell(c, "#8FE6F5", "#155C78", Math.max(1.4, r * 0.12)); polygon(c, [0, -r, r * 0.5, 0, 0, r * 0.55]); c.fillStyle = "#4FBFDC"; c.fill(); polygon(c, [-r * 0.5, 0, 0, -r, 0, r * 0.1]); c.fillStyle = "#D9FAFF"; c.fill(); c.restore();
}
function brocken(c: Ctx, x: number, y: number, r: number, w: number, glut = true): void {
  c.save(); c.translate(x, y); c.rotate(w); const P = [-r, -r * 0.2, -r * 0.4, -r * 0.9, r * 0.5, -r * 0.8, r, -r * 0.05, r * 0.6, r * 0.75, -r * 0.35, r * 0.85];
  polygon(c, P); fuell(c, glut ? "#4A2A24" : "#8B6B4A", glut ? "#24100E" : "#3A2412", Math.max(1.6, r * 0.12));
  polygon(c, [-r * 0.4, -r * 0.9, r * 0.5, -r * 0.8, r * 0.1, -r * 0.2, -r * 0.6, -r * 0.2]); c.fillStyle = glut ? "#6B4037" : "#B08D66"; c.fill();
  if (glut) { c.beginPath(); c.moveTo(-r * 0.6, r * 0.1); c.lineTo(-r * 0.1, r * 0.2); c.lineTo(r * 0.1, r * 0.6); c.moveTo(-r * 0.1, r * 0.2); c.lineTo(r * 0.55, -r * 0.1); line(c, "#FF9A2E", Math.max(1.4, r * 0.16)); line(c, "#FFE066", Math.max(0.7, r * 0.06)); }
  c.restore();
}
function schleim(c: Ctx, x: number, y: number, r: number): void {
  ellipse(c, x, y, r, r * 0.9); fuell(c, "#B7E63A", "#4E7A12", Math.max(1.6, r * 0.14)); ellipse(c, x - r * 0.3, y - r * 0.34, r * 0.3, r * 0.2); c.fillStyle = "rgba(255,255,255,.75)"; c.fill();
}

// ---------- Zeichnen ----------

/** Zeichnet die festen Teile eines Luftschiffs oder Bosses um den Ursprung, Nase rechts. */
export function drawLuftschiff(c: Ctx, L: EnemyLook, o: DrawOpts = {}): void {
  const G = luftschiffGeom(L), { len, hh: H, s } = G, mods = o.mods ?? 0, dmg = o.dmg ?? 0, zombie = L.kind === "luftschiff" && (mods & MOD.zombie) !== 0;
  const col = zombie ? mix(L.color, "#7E9B62", 0.68) : L.color, lw = Math.max(2.4, Math.min(5, s * 0.085)), elite = L.kind === "boss" && (mods & MOD.elite) !== 0, stufe = o.stufe ?? 1;
  c.lineJoin = "round"; c.lineCap = "round";
  const haut = (form: () => void, f: string, innen: () => void): void => {
    form(); c.fillStyle = wolbung(c, 0, H, f); c.fill(); c.save(); form(); c.clip(); innen();
    if (dmg) schaden(c, G, dmg, f);
    if (mods & MOD.fort && L.kind === "luftschiff") panzer(c, G, L.form === "bad" || L.form === "zomg" ? [-0.34, -0.12, 0.27] : [-0.28, 0.06]);
    if (zombie) stiche(c, G);
    c.restore(); form(); if (elite) line(c, "#FFC93C", lw * 2.1); form(); line(c, rand(f), lw);
    c.beginPath(); c.moveTo(-len * 0.2, -H * 0.5); c.quadraticCurveTo(len * 0.08, -H * 0.68, len * 0.3, -H * 0.46); line(c, "rgba(255,255,255,.4)", Math.max(2.4, H * 0.13));
  };
  const zacken = (): void => { if (elite) for (const d of [-1, 1]) for (let i = 0; i < 5; i++) { const x = (-0.22 + i * 0.12) * len; polygon(c, [x - len * 0.036, d * H * 0.84, x - len * 0.026, d * H * 1.34, x + len * 0.036, d * H * 0.84]); fuell(c, "#FFC93C", "#5A3B06", Math.max(1.2, s * 0.028)); } };
  switch (L.form) {
    case "moab": {
      flossen(c, G, zombie ? col : "#4AA9DA"); gondeln(c, G, -0.02, zombie ? col : "#DCE9F2", 0.9);
      haut(() => rumpf(c, G), col, () => { for (const y of [-0.58, 0.58]) { c.beginPath(); c.moveTo(-len / 2, 0); c.bezierCurveTo(-len * 0.3, H * y, len * 0.25, H * y * 1.1, len / 2, 0); line(c, zombie ? "#C9D3BE" : "#F6FBFF", H * 0.25); } naehte(c, G, col, [-0.22, 0.02]); nase(c, G, 0.3, zombie ? "#C9D3BE" : "#FFFFFF"); });
      ruecken(c, G, zombie ? col : "#4AA9DA"); break;
    }
    case "bfb": {
      flossen(c, G, zombie ? col : "#A81E1C", { weit: 1.7 }); gondeln(c, G, 0.08, zombie ? col : "#7D1616"); gondeln(c, G, -0.16, zombie ? col : "#7D1616", 0.85);
      haut(() => rumpf(c, G), col, () => { for (const x of [-0.34, -0.14, 0.06]) band(c, G, x, 0.075, zombie ? "#55684A" : "#8E1512"); band(c, G, 0.24, 0.035, "#FFE3B0"); naehte(c, G, col, [-0.24, -0.04, 0.16]); nase(c, G, 0.32, zombie ? "#8DA07D" : "#3B3F4A"); c.fillStyle = DUNKEL(c, H); c.fillRect(-len, -H * 1.1, len * 2, H * 2.2); });
      ruecken(c, G, zombie ? col : "#A81E1C", -0.14, -0.62); break;
    }
    case "zomg": {
      flossen(c, G, zombie ? col : "#226B22", { weit: 1.75, vorn: -0.2, hinten: -0.6 }); gondeln(c, G, 0.12, "#30363A", 1.05); gondeln(c, G, -0.1, "#30363A", 0.95);
      haut(() => rumpf(c, G, 0.74), col, () => { for (const x of [-0.42, -0.26, -0.1]) band(c, G, x, 0.07, zombie ? "#4D6244" : "#1F5A1F"); naehte(c, G, col, [-0.34, -0.18, -0.02, 0.4]); c.fillStyle = DUNKEL(c, H); c.fillRect(-len, -H * 1.1, len * 2, H * 2.2); });
      ruecken(c, G, zombie ? col : "#226B22", -0.12, -0.63); if (!(mods & MOD.fort)) nasenRing(c, G, "#1F5A1F"); totenkopf(c, len * 0.22, H * 0.66, dmg); break;
    }
    case "ddt": {
      for (const d of [-1, 1]) { // gepfeilte Flügel
        polygon(c, [len * 0.12, d * H * 0.8, -len * 0.3, d * H * 2.1, -len * 0.46, d * H * 2.05, -len * 0.38, d * H * 0.6]); fuell(c, d < 0 ? "#454A52" : "#24272C", "#101216", lw * 0.9);
        polygon(c, [-len * 0.06, d * H * 1.18, -len * 0.3, d * H * 1.92, -len * 0.36, d * H * 1.9, -len * 0.16, d * H * 1.14]); c.fillStyle = "#6E1F1F"; c.fill();
        c.beginPath(); c.ellipse(-len * 0.44, d * H * 0.62, len * 0.1, H * 0.27, 0, 0, Math.PI * 2); fuell(c, "#5A616B", "#101216", lw * 0.7);
      }
      haut(() => rumpf(c, G, 0.28, 0.6), col, () => { for (const [x, y, a, b, r, f] of [[-0.3, -0.4, 0.13, 0.4, 0.3, "#55603F"], [-0.1, 0.45, 0.15, 0.4, -0.2, "#17191D"], [0.1, -0.45, 0.13, 0.36, 0.2, "#6B7350"], [0.27, 0.3, 0.12, 0.34, -0.3, "#55603F"], [-0.4, 0.4, 0.1, 0.36, 0.1, "#6B7350"], [-0.02, -0.05, 0.1, 0.24, 0.5, "#17191D"], [0.36, -0.3, 0.08, 0.3, 0, "#17191D"]] as const) { c.beginPath(); c.ellipse(x * len, y * H, a * len, b * H, r, 0, Math.PI * 2); c.fillStyle = f; c.fill(); } naehte(c, G, col, [-0.2, 0.1]); c.fillStyle = DUNKEL(c, H); c.fillRect(-len, -H * 1.1, len * 2, H * 2.2); });
      ruecken(c, G, "#6E1F1F", -0.12, -0.56);
      c.beginPath(); c.ellipse(len * 0.28, 0, len * 0.075, H * 0.3, 0, 0, Math.PI * 2); fuell(c, "#FF5A3C", "#101216", lw * 0.6); ellipse(c, len * 0.29, -H * 0.08, len * 0.03, H * 0.08); c.fillStyle = "rgba(255,255,255,.7)"; c.fill(); break;
    }
    case "bad": {
      flossen(c, G, zombie ? col : "#5B2489", { weit: 1.95, vorn: -0.18, hinten: -0.6 });
      for (const d of [-1, 1]) { // zwei Beiboote an den Seiten
        c.beginPath(); c.moveTo(-len * 0.1, d * H * 0.6); c.lineTo(-len * 0.08, d * H * 1.3); c.moveTo(len * 0.12, d * H * 0.6); c.lineTo(len * 0.1, d * H * 1.3); line(c, "#2C1244", s * 0.13);
        c.beginPath(); c.ellipse(0, d * H * 1.32, len * 0.21, H * 0.33, 0, 0, Math.PI * 2); fuell(c, wolbung(c, d * H * 1.32, H * 0.33, "#B25BE8"), "#2C1244", lw * 0.8);
        c.beginPath(); c.ellipse(len * 0.13, d * H * 1.32, len * 0.07, H * 0.24, 0, -1.3, 1.3); fuell(c, "#FF6FD0", "#2C1244", lw * 0.5);
      }
      haut(() => rumpf(c, G, 0.8), col, () => {
        for (const x of [-0.4, -0.22, -0.04, 0.14]) { polygon(c, [x * len, -H * 1.1, (x + 0.055) * len, -H * 1.1, (x + 0.11) * len, 0, (x + 0.055) * len, H * 1.1, x * len, H * 1.1, (x + 0.055) * len, 0]); c.fillStyle = "#5B2489"; c.fill(); }
        naehte(c, G, col, []); nase(c, G, 0.33, "#FF6FD0"); c.fillStyle = DUNKEL(c, H); c.fillRect(-len, -H * 1.1, len * 2, H * 2.2);
      });
      ruecken(c, G, zombie ? col : "#5B2489", -0.1, -0.63);
      for (let i = 0; i < 6; i++) { const x = (-0.3 + i * 0.11) * len; ellipse(c, x, 0, H * 0.1, H * 0.1); fuell(c, "#FFF1A8", "#2C1244", Math.max(1.4, s * 0.03)); }
      if (!(mods & MOD.fort)) for (const y of [-0.5, 0, 0.5]) { const x = len * (0.47 - y * y * 0.24); polygon(c, [x - len * 0.02, y * H - H * 0.13, x + len * 0.06, y * H, x - len * 0.02, y * H + H * 0.13]); fuell(c, "#FFE066", "#2C1244", Math.max(1.4, s * 0.035)); }
      break;
    }
    case "bloonarius": {
      flossen(c, G, "#D9771E", { weit: 1.45, vorn: -0.18, hinten: -0.52 }); if (stufe >= 3) gondeln(c, G, 0.02, "#D9771E", 1.1); zacken();
      const n = 5 + stufe * 2; for (const d of [-1, 1]) for (let i = 0; i < n; i++) { const x = -0.38 + (0.78 * i) / (n - 1), q = Math.sqrt(Math.max(0, 1 - (x * 1.9) ** 2)); schleim(c, x * len, d * H * (0.3 + 0.72 * q), H * (0.12 + 0.05 * ((i * 7) % 3))); }
      haut(() => rumpf(c, G, 0.86, 0.62), col, () => {
        for (const y of [-0.78, 0.78]) { c.beginPath(); c.moveTo(-len / 2, 0); c.bezierCurveTo(-len * 0.32, H * y * 1.3, len * 0.28, H * y * 1.4, len / 2, 0); line(c, "#E8862A", H * 0.42); }
        naehte(c, G, col, [-0.2, 0.05]);
        c.beginPath(); c.moveTo(len * 0.5, -H); for (let i = 0; i <= 8; i++) c.quadraticCurveTo(len * (0.12 + ((i * 5) % 3) * 0.045), H * (-1 + i * 0.25 - 0.12), len * (0.24 + ((i * 3) % 2) * 0.05), H * (-1 + i * 0.25)); c.lineTo(len * 0.6, H); c.closePath(); fuell(c, "#A6D92C", "#4E7A12", lw * 0.6);
      });
      for (const [x, y, r] of [[-0.24, -0.4, 0.16], [-0.08, 0.36, 0.2], [0.06, -0.5, 0.13], [-0.32, 0.24, 0.12], [0.1, 0.1, 0.1]].slice(0, 2 + stufe)) schleim(c, x * len, y * H, r * H);
      for (const d of [-1, 1]) auge(c, len * 0.32, d * H * 0.34, H * 0.19, "#FFF3B8", "#D8332B", d); break;
    }
    case "lych": {
      flossen(c, G, "#38285A", { weit: 2.1, vorn: -0.14, hinten: -0.6, kraus: true });
      for (const d of [-1, 1]) { polygon(c, [len * 0.2, d * H * 0.7, len * 0.02, d * H * 1.75, -len * 0.05, d * H * 1.45, -len * 0.09, d * H * 1.6, -len * 0.06, d * H * 0.8]); fuell(c, d < 0 ? "#54408A" : "#2C1F48", "#150D26", lw * 0.8); }
      zacken();
      haut(() => rumpf(c, G, 0.6), col, () => {
        c.beginPath(); c.moveTo(-len * 0.44, 0); c.lineTo(len * 0.2, 0); line(c, "#E9E2C8", H * 0.13);
        for (let i = 0; i < 6; i++) { const x = (-0.36 + i * 0.1) * len, w = H * (0.42 + i * 0.09); c.beginPath(); c.moveTo(x, -w); c.quadraticCurveTo(x + len * 0.06, 0, x, w); line(c, "#E9E2C8", H * 0.12); }
        c.fillStyle = DUNKEL(c, H); c.fillRect(-len, -H * 1.1, len * 2, H * 2.2); nase(c, G, 0.24, "#D8D0B2", lw * 0.6);
      });
      for (const [x, y, r] of [[0.33, 0, 0.27], [0.3, -0.48, 0.17], [0.3, 0.48, 0.17], [0.42, -0.26, 0.12], [0.42, 0.26, 0.12]]) auge(c, x * len, y * H, r * H, "#1C3A2B", "#6CFFAE");
      break;
    }
    case "vortex": {
      for (const d of [-1, 1]) for (const [a, b, w] of [[0.12, -0.16, 1.7], [-0.16, -0.5, 2.05]]) { c.beginPath(); c.moveTo(a * len, d * H * 0.75); c.quadraticCurveTo((a - 0.04) * len, d * H * w, b * len, d * H * w * 1.06); c.quadraticCurveTo((b + 0.1) * len, d * H * 1.15, (a - 0.2) * len, d * H * 0.6); c.closePath(); fuell(c, d < 0 ? "#7FD3F0" : "#1F6A92", "#0E2F45", lw * 0.8); }
      zacken();
      haut(() => rumpf(c, G, 0.5, 0.3), col, () => { for (let i = 0; i < 5; i++) { const x = (-0.44 + i * 0.17) * len; c.beginPath(); c.moveTo(x, H * 1.1); c.bezierCurveTo(x + len * 0.12, H * 0.4, x - len * 0.02, -H * 0.4, x + len * 0.12, -H * 1.1); line(c, "#D9F4FF", H * 0.17); } nase(c, G, 0.36, "#D9F4FF"); c.fillStyle = DUNKEL(c, H); c.fillRect(-len, -H * 1.1, len * 2, H * 2.2); });
      for (const [x, y, r] of [[0.24, -0.36, 0.23], [0.24, 0.36, 0.23], [0.35, -0.17, 0.14], [0.35, 0.17, 0.14]]) auge(c, x * len, y * H, r * H, "#FFFBE0", "#FFB703", Math.sign(y));
      break;
    }
    case "dreadbloon": {
      flossen(c, G, "#E9B52B", { weit: 1.7, vorn: -0.2, hinten: -0.56 });
      polygon(c, [len * 0.36, -H * 0.62, len * 0.66, 0, len * 0.36, H * 0.62]); fuell(c, wolbung(c, 0, H * 0.62, "#9AA3AE"), "#2A2F3A", lw); zacken();
      haut(() => rumpf(c, G, 0.95, 0.75), col, () => {
        for (const x of [-0.12, 0.04, 0.2]) band(c, G, x, 0.05, "#F2C230"); naehte(c, G, col, [-0.02, 0.14, 0.3]);
        for (let i = 0; i < 3; i++) { c.save(); c.translate((-0.5 + i * 0.12) * len, 0); platte(c, 0, -H * 1.05, len * 0.125, H * 2.1, 3); c.restore(); for (const y of [-0.6, -0.2, 0.2, 0.6]) niete(c, (-0.44 + i * 0.12) * len, y * H, Math.max(1.8, s * 0.035)); }
        c.fillStyle = DUNKEL(c, H); c.fillRect(-len, -H * 1.1, len * 2, H * 2.2);
      });
      if (mods & MOD.schale) for (const [x, y, r, w] of [[-0.4, -0.5, 0.42, 0.3], [-0.4, 0.45, 0.44, 1.2], [-0.24, 0, 0.5, 2], [-0.2, -0.85, 0.4, 0.8], [-0.18, 0.85, 0.42, 2.4], [-0.04, -0.4, 0.46, 1.5], [-0.03, 0.45, 0.46, 0.2], [0.09, -0.9, 0.38, 2.7], [0.1, 0.9, 0.38, 1], [0.13, 0.02, 0.48, 0.6], [0.24, -0.55, 0.42, 1.9], [0.24, 0.56, 0.42, 2.9], [-0.46, 0, 0.36, 1.1]]) brocken(c, x * len, y * H, r * H, w, false);
      for (const d of [-1, 1]) auge(c, len * 0.34, d * H * 0.44, H * 0.17, "#FFF3B8", "#C8371F", d); break;
    }
    case "phayze": {
      for (const d of [-1, 1]) { polygon(c, [-len * 0.28, d * H * 0.7, -len * 0.5, d * H * 1.6, -len * 0.58, d * H * 1.5, -len * 0.46, d * H * 0.45]); fuell(c, "#383B49", "#0B0C12", lw * 0.8); }
      for (const x of [-0.2, 0.05]) { rrect(c, x * len, -H * 0.5, len * 0.07, H, 3); fuell(c, "#6B7284", "#0B0C12", lw * 0.7); }
      zacken();
      for (const d of [-1, 1]) {
        const y = d * H * 0.54; rumpf(c, G, 0.5, 0.5, y, 0.5); fuell(c, wolbung(c, y, H * 0.5, "#30323E")); c.save(); rumpf(c, G, 0.5, 0.5, y, 0.5); c.clip();
        for (const x of [-0.3, -0.08, 0.14]) { polygon(c, [x * len, y - H * 0.55, (x + 0.03) * len, y - H * 0.55, (x + 0.08) * len, y, (x + 0.03) * len, y + H * 0.55, x * len, y + H * 0.55, (x + 0.05) * len, y]); c.fillStyle = "#7B4BFF"; c.fill(); }
        c.fillStyle = "rgba(255,255,255,.1)"; c.fillRect(-len / 2, y - H * 0.3, len, H * 0.12);
        if (dmg) { c.save(); c.translate(0, y); c.scale(1, 0.55); schaden(c, G, dmg, "#4A4D5E"); c.restore(); }
        c.restore(); rumpf(c, G, 0.5, 0.5, y, 0.5); if (elite) line(c, "#FFC93C", lw * 2); rumpf(c, G, 0.5, 0.5, y, 0.5); line(c, "#0B0C12", lw);
      }
      polygon(c, [-len * 0.36, 0, -len * 0.6, -H * 0.2, -len * 0.62, H * 0.2]); fuell(c, "#4A4E60", "#0B0C12", lw * 0.7);
      rrect(c, len * 0.36, -H * 1.02, len * 0.1, H * 2.04, len * 0.03); fuell(c, wolbung(c, 0, H, "#AEB6C4"), "#1C1F2A", lw); for (const y of [-0.75, 0, 0.75]) niete(c, len * 0.41, y * H, Math.max(2, s * 0.045));
      for (const d of [-1, 1]) { c.beginPath(); c.ellipse(len * 0.28, d * H * 0.54, len * 0.05, H * 0.17, 0, 0, Math.PI * 2); fuell(c, "#5CF2FF", "#0B0C12", lw * 0.5); }
      break;
    }
    case "blastapopoulos": {
      flossen(c, G, "#8E1C12", { weit: 1.6, vorn: -0.22, hinten: -0.54 });
      for (const d of [-1, 1]) { rrect(c, -len * 0.3, d * H * 1.18 - H * 0.36, len * 0.32, H * 0.72, H * 0.3); fuell(c, wolbung(c, d * H * 1.18, H * 0.36, "#6D7583"), "#22252F", lw); c.beginPath(); c.ellipse(len * 0.02, d * H * 1.18, len * 0.025, H * 0.34, 0, 0, Math.PI * 2); fuell(c, "#22252F"); band2(c, -len * 0.2, d * H * 1.18, len * 0.04, H * 0.36, "#F2C230"); }
      zacken();
      haut(() => rumpf(c, G, 0.82, 0.55), col, () => {
        for (const x of [-0.4, -0.24, -0.08, 0.08]) { c.beginPath(); c.moveTo(x * len, -H * 1.1); c.lineTo((x + 0.09) * len, 0); c.lineTo(x * len, H * 1.1); c.lineTo((x + 0.06) * len, H * 1.1); c.lineTo((x + 0.15) * len, 0); c.lineTo((x + 0.06) * len, -H * 1.1); c.closePath(); c.fillStyle = "#8E1C12"; c.fill(); }
        naehte(c, G, col, []); c.fillStyle = DUNKEL(c, H); c.fillRect(-len, -H * 1.1, len * 2, H * 2.2);
      });
      for (const [x, y, r, w] of [[-0.36, -0.42, 0.26, 0.4], [-0.3, 0.44, 0.3, 1.4], [-0.06, -0.56, 0.22, 2.2], [0.02, 0.6, 0.26, 0.9], [0.14, -0.7, 0.18, 1.8], [-0.14, 0.04, 0.2, 2.8]].slice(0, 3 + stufe)) brocken(c, x * len, y * H, r * H, w);
      for (const d of [-1, 1]) auge(c, len * 0.31, d * H * 0.38, H * 0.25, "#F3E8FF", "#9A3FD5", d);
      c.beginPath(); c.moveTo(len * 0.43, -H * 0.3); c.quadraticCurveTo(len * 0.47, 0, len * 0.43, H * 0.3); line(c, "#4A0F0A", lw); break;
    }
    case "diamondback": {
      for (const d of [-1, 1]) { c.beginPath(); c.moveTo(-len * 0.46, d * H * 0.3); c.bezierCurveTo(-len * 0.4, d * H * 2, -len * 0.02, d * H * 2.1, len * 0.18, d * H * 0.9); c.closePath(); fuell(c, d < 0 ? "#57BFB0" : "#1C5E57", "#0E332F", lw); }
      zacken();
      const kopf = (): void => { c.beginPath(); c.moveTo(-len * 0.5, 0); c.bezierCurveTo(-len * 0.5, -H * 0.8, -len * 0.3, -H * 1.1, -len * 0.05, -H * 1.12); c.bezierCurveTo(len * 0.2, -H * 1.1, len * 0.3, -H * 0.62, len * 0.5, -H * 0.42); c.quadraticCurveTo(len * 0.57, 0, len * 0.5, H * 0.42); c.bezierCurveTo(len * 0.3, H * 0.62, len * 0.2, H * 1.1, -len * 0.05, H * 1.12); c.bezierCurveTo(-len * 0.3, H * 1.1, -len * 0.5, H * 0.8, -len * 0.5, 0); c.closePath(); };
      haut(kopf, col, () => { for (const [x, k] of [[-0.3, 0.6], [-0.06, 0.66], [0.16, 0.42]]) raute(c, x * len, 0, len * 0.12, H * k, "#F2D7A0", "#8A5A2A"); });
      kristall(c, -len * 0.3, 0, H * 0.4, -0.5); kristall(c, -len * 0.14, -H * 0.3, H * 0.3, 0.2); kristall(c, -len * 0.14, H * 0.3, H * 0.3, 2.4);
      for (const d of [-1, 1]) { auge(c, len * 0.2, d * H * 0.6, H * 0.23, "#FFE066", "#D8332B", d); ellipse(c, len * 0.46, d * H * 0.17, H * 0.06, H * 0.045); c.fillStyle = "#0E332F"; c.fill(); }
      break;
    }
    case "glied": {
      const ring = (): void => { c.beginPath(); c.ellipse(0, 0, len * 0.5, H, 0, 0, Math.PI * 2); c.closePath(); };
      haut(ring, "#2F8F83", () => { raute(c, 0, 0, len * 0.3, H * 0.66, "#F2D7A0", "#8A5A2A"); for (const d of [-1, 1]) for (const x of [-0.3, 0, 0.3]) raute(c, x * len, d * H * 0.92, len * 0.1, H * 0.22, "#1C5E57", "#0E332F"); });
      if (mods & MOD.schale) { polygon(c, [-len * 0.34, -H * 0.5, -len * 0.86, 0, -len * 0.34, H * 0.5]); fuell(c, wolbung(c, 0, H * 0.5, "#57BFB0"), "#0E332F", lw); kristall(c, -len * 0.62, 0, H * 0.5, -Math.PI / 2); kristall(c, -len * 0.18, -H * 0.44, H * 0.42, -0.9); kristall(c, -len * 0.18, H * 0.44, H * 0.42, -2.2); }
      break;
    }
  }
}
function nasenRing(c: Ctx, G: ZepG, col: string): void { c.save(); rumpf(c, G, 0.74); c.clip(); nase(c, G, 0.4, col); c.restore(); }
function band2(c: Ctx, x: number, y: number, w: number, h: number, col: string): void { c.fillStyle = col; c.fillRect(x, y - h, w, h * 2); c.strokeStyle = "#22252F"; c.lineWidth = 1.6; c.strokeRect(x, y - h, w, h * 2); }
function raute(c: Ctx, x: number, y: number, a: number, b: number, f: string, r: string): void { polygon(c, [x - a, y, x, y - b, x + a, y, x, y + b]); fuell(c, f, r, 2); polygon(c, [x - a * 0.5, y, x, y - b * 0.5, x + a * 0.5, y, x, y + b * 0.5]); c.fillStyle = r; c.fill(); }

// ---------- Live-Teile (jedes Frame) ----------

export interface ZepLive {
  now: number; spd: number; id: number;
  /** Eingefroren oder festgehalten: Propeller stehen. */
  still: boolean;
  /** Rest von Schild oder Panzer (0–1). */
  schild: number;
  stufe: number;
  /** Hitze des Blastapopoulos (0–1). */
  hitze: number;
}

/** Propeller [x, y, Radius]. */
function propeller(L: EnemyLook, G: ZepG, stufe: number): number[][] {
  const { len: l, hh: H } = G, heck = (r: number): number[] => [-l * 0.515, 0, H * r];
  switch (L.form) {
    case "moab": return [heck(0.5), [l * 0.075, -H * 1.24, H * 0.28], [l * 0.075, H * 1.24, H * 0.28]];
    case "bfb": return [heck(0.55), ...[0.18, -0.07].flatMap((x) => [[x * l, -H * 1.24, H * 0.3], [x * l, H * 1.24, H * 0.3]])];
    case "zomg": return [heck(0.58), ...[0.22, 0].flatMap((x) => [[x * l, -H * 1.24, H * 0.32], [x * l, H * 1.24, H * 0.32]])];
    case "bad": return [heck(0.62), [-l * 0.22, -H * 1.32, H * 0.38], [-l * 0.22, H * 1.32, H * 0.38]];
    case "bloonarius": return [heck(0.8 + stufe * 0.07), ...(stufe >= 3 ? [[l * 0.12, -H * 1.24, H * 0.34], [l * 0.12, H * 1.24, H * 0.34]] : [])];
    case "lych": case "dreadbloon": return [heck(0.6)];
    default: return [];
  }
}

function flamme(c: Ctx, x: number, y: number, w: number, l: number, aussen = "rgba(255,122,61,.9)"): void {
  for (const [k, f] of [[1, aussen], [0.55, "#FFE066"]] as const) { c.beginPath(); c.moveTo(x, y - w * k); c.quadraticCurveTo(x - l * k, y - w * 0.3 * k, x - l * k * 1.15, y); c.quadraticCurveTo(x - l * k, y + w * 0.3 * k, x, y + w * k); c.closePath(); c.fillStyle = f; c.fill(); }
}

/** Bewegte Teile um den Ursprung, Nase rechts. */
export function luftschiffLive(c: Ctx, L: EnemyLook, v: ZepLive): void {
  const G = luftschiffGeom(L), { len, hh: H, s } = G, t = v.now + v.id * 0.37, spin = v.still ? 0.8 : t * (13 + Math.abs(v.spd) * 10);
  for (const [x, y, r] of propeller(L, G, v.stufe)) {
    ellipse(c, x, y, r * 0.2, r); c.fillStyle = "rgba(225,232,242,.34)"; c.fill();
    for (const o of [0, Math.PI]) { const b = Math.sin(spin + o) * r; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(spin + o) * r * 0.14, y + b); line(c, INK, Math.max(3, s * 0.1)); line(c, L.form === "bloonarius" ? "#F2C230" : "#D3DAE3", Math.max(1.4, s * 0.05)); }
    ellipse(c, x, y, r * 0.17, r * 0.17); fuell(c, "#5C6378", INK, 1.2);
  }
  switch (L.form) {
    case "ddt": if (!v.still) for (const d of [-1, 1]) flamme(c, -len * 0.53, d * H * 0.62, H * 0.24, len * (0.13 + 0.04 * Math.sin(t * 38 + d))); break;
    case "blastapopoulos":
      if (!v.still) for (const d of [-1, 1]) flamme(c, -len * 0.3, d * H * 1.18, H * 0.32, len * (0.15 + 0.05 * Math.sin(t * 31 + d * 2)) * (1 + v.hitze));
      for (const d of [-1, 1]) for (let i = 0; i < 3; i++) { const a = spin * 0.7 + (i * Math.PI) / 1.5; c.beginPath(); c.moveTo(len * 0.022, d * H * 1.18); c.lineTo(len * 0.022 + Math.cos(a) * 2, d * H * 1.18 + Math.sin(a) * H * 0.3); line(c, "#AEB6C4", Math.max(2, s * 0.05)); }
      if (v.hitze > 0.02) { rumpf(c, G, 0.82, 0.55); c.fillStyle = `rgba(255,70,20,${0.42 * v.hitze + (v.hitze > 0.75 ? 0.12 * Math.sin(t * 14) : 0)})`; c.fill(); }
      break;
    case "dreadbloon": { // Bohrer dreht sich
      c.save(); polygon(c, [len * 0.38, -H * 0.58, len * 0.66, 0, len * 0.38, H * 0.58]); c.clip();
      for (let i = -1; i < 6; i++) { const x = len * (0.36 + ((i + (v.still ? 0 : (t * 2.4) % 1)) * 0.06)); c.beginPath(); c.moveTo(x, H * 0.7); c.quadraticCurveTo(x + len * 0.05, 0, x + len * 0.035, -H * 0.7); line(c, "#4A525E", Math.max(2.4, s * 0.055)); }
      c.restore(); break;
    }
    case "vortex": { // ständig von Wind umgeben
      for (let i = 0; i < 4; i++) { const a = t * 2.6 + (i * Math.PI) / 2, r = 1 + 0.1 * Math.sin(t * 3 + i); c.beginPath(); c.ellipse(0, 0, len * 0.6 * r, H * 1.9 * r, 0, a, a + 0.85); line(c, "rgba(217,244,255,.75)", Math.max(2, s * 0.06)); c.beginPath(); c.ellipse(0, 0, len * 0.52 * r, H * 1.55 * r, 0, a + 0.5, a + 1.1); line(c, "rgba(255,255,255,.4)", Math.max(1.4, s * 0.035)); }
      break;
    }
    case "lych": { const g = 0.5 + 0.5 * Math.sin(t * 2.6); ellipse(c, len * 0.34, 0, H * 0.42, H * 0.42); c.fillStyle = `rgba(108,255,174,${0.12 + 0.2 * g})`; c.fill(); break; }
    case "phayze": { const k = (t * 0.7) % 1; for (const d of [-1, 1]) { c.beginPath(); c.moveTo((-0.4 + 0.76 * k) * len, d * H * 0.54 - H * 0.42); c.lineTo((-0.4 + 0.76 * k) * len, d * H * 0.54 + H * 0.42); line(c, `rgba(123,240,255,${0.7 * Math.sin(k * Math.PI)})`, Math.max(2, s * 0.05)); } break; }
    case "diamondback": if (Math.sin(t * 2.1) > 0.3) { const z = Math.sin(t * 26) * H * 0.14; c.beginPath(); c.moveTo(len * 0.53, 0); c.lineTo(len * 0.68, z * 0.5); c.moveTo(len * 0.66, z * 0.45); c.lineTo(len * 0.76, z - H * 0.14); c.moveTo(len * 0.66, z * 0.45); c.lineTo(len * 0.76, z + H * 0.14); line(c, "#E3202B", Math.max(2, s * 0.05)); } break;
  }
  // Schildblase: Phayze und der Schwanz der Schlange
  if (v.schild > 0 && (L.form === "phayze" || L.form === "glied")) {
    const f = L.form === "phayze" ? "123,75,255" : "120,230,255", a = 0.55 + 0.2 * Math.sin(t * 4);
    c.beginPath(); c.ellipse(0, 0, len * 0.64, H * 1.75, 0, 0, Math.PI * 2); c.fillStyle = `rgba(${f},${0.1 + 0.14 * v.schild})`; c.fill(); line(c, `rgba(${f},${a})`, Math.max(2, s * 0.06) * (0.5 + v.schild)); 
    c.beginPath(); c.ellipse(0, 0, len * 0.6, H * 1.6, 0, 3.6, 4.4); line(c, "rgba(255,255,255,.75)", Math.max(1.6, s * 0.04));
  }
}

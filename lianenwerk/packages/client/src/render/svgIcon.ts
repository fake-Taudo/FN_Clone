// Zeichnet die eigenen UI-Icons (ui/icons.ts, 32×32-Raster) direkt auf Canvas, damit Spielgrafik und Oberfläche
// dieselben Symbole tragen (Teil 2, 4.2: Immunitäts-Abzeichen „dieselben Icons wie in der UI“).
// Kleiner Leser für die Elemente, die die Icons benutzen: path, circle, ellipse, rect. Ergebnis je Icon gecacht.
import { iconBody } from "../ui/icons";
import type { Ctx } from "./art";

interface Op {
  p: Path2D;
  fill: string | null;
  stroke: string | null;
  sw: number;
  dash: number[] | null;
  opacity: number;
  cap: CanvasLineCap;
  join: CanvasLineJoin;
}

const cache = new Map<string, Op[] | null>();

function parse(svg: string): Op[] {
  const ops: Op[] = [];
  for (const m of svg.matchAll(/<(path|circle|ellipse|rect)\b([^>]*?)\/?>/g)) {
    const a: Record<string, string> = {};
    // Wie der HTML-Parser: das erste Vorkommen eines Attributs gilt
    for (const am of m[2].matchAll(/([a-z-]+)="([^"]*)"/g)) if (!(am[1] in a)) a[am[1]] = am[2];
    let p: Path2D;
    if (m[1] === "path") p = new Path2D(a.d);
    else {
      p = new Path2D();
      if (m[1] === "circle") p.arc(+a.cx, +a.cy, +a.r, 0, Math.PI * 2);
      else if (m[1] === "ellipse") p.ellipse(+a.cx, +a.cy, +a.rx, +a.ry, 0, 0, Math.PI * 2);
      else {
        const x = +(a.x ?? 0), y = +(a.y ?? 0), w = +a.width, h = +a.height, r = Math.min(+(a.rx ?? 0), w / 2, h / 2);
        if (r > 0) {
          p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r);
          p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath();
        } else p.rect(x, y, w, h);
      }
    }
    ops.push({
      p,
      fill: a.fill === "none" ? null : a.fill ?? "#000",
      stroke: a.stroke && a.stroke !== "none" ? a.stroke : null,
      sw: +(a["stroke-width"] ?? 1),
      dash: a["stroke-dasharray"] ? a["stroke-dasharray"].split(/[ ,]+/).map(Number) : null,
      opacity: +(a.opacity ?? 1),
      cap: (a["stroke-linecap"] as CanvasLineCap) ?? "butt",
      join: (a["stroke-linejoin"] as CanvasLineJoin) ?? "miter",
    });
  }
  return ops;
}

function opsOf(name: string): Op[] | null {
  let ops = cache.get(name);
  if (ops === undefined) {
    const body = typeof Path2D !== "undefined" ? iconBody(name) : undefined;
    ops = body ? parse(body) : null;
    cache.set(name, ops);
  }
  return ops;
}

/** Zeichnet ein Icon zentriert bei (x, y) mit der Kantenlänge `size`. false, wenn es das Icon nicht gibt. */
export function drawIcon(c: Ctx, name: string, x: number, y: number, size: number): boolean {
  const ops = opsOf(name);
  if (!ops) return false;
  c.save();
  c.translate(x - size / 2, y - size / 2);
  c.scale(size / 32, size / 32);
  for (const o of ops) {
    c.globalAlpha = o.opacity;
    if (o.fill) { c.fillStyle = o.fill; c.fill(o.p); }
    if (o.stroke) {
      c.strokeStyle = o.stroke; c.lineWidth = o.sw; c.lineCap = o.cap; c.lineJoin = o.join;
      c.setLineDash(o.dash ?? []);
      c.stroke(o.p);
    }
  }
  c.setLineDash([]);
  c.restore();
  return true;
}

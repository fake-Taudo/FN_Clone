// Kleine gemeinsame Teile des Titelbilds.
type C = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** Blatt vom Ursprung nach rechts, Länge `l`. */
export function blatt(c: C, l: number, farbe: string, rand = "#143F12"): void {
  c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(l * 0.18, -l * 0.42, l * 0.68, -l * 0.44, l, 0); c.bezierCurveTo(l * 0.68, l * 0.4, l * 0.2, l * 0.38, 0, 0); c.closePath();
  c.lineJoin = "round"; c.strokeStyle = "#fff"; c.lineWidth = l * 0.3; c.stroke(); c.strokeStyle = rand; c.lineWidth = l * 0.13; c.stroke(); c.fillStyle = farbe; c.fill();
  c.save(); c.clip(); c.fillStyle = "rgba(10,70,10,.28)"; c.beginPath(); c.moveTo(0, 0); c.lineTo(l, 0); c.lineTo(l, l); c.lineTo(0, l); c.fill(); c.restore();
  c.beginPath(); c.moveTo(l * 0.08, 0); c.lineTo(l * 0.82, 0); for (const k of [0.32, 0.54]) { c.moveTo(l * k, 0); c.lineTo(l * (k + 0.14), -l * 0.15); c.moveTo(l * k, 0); c.lineTo(l * (k + 0.14), l * 0.14); }
  c.strokeStyle = "rgba(12,58,12,.7)"; c.lineWidth = l * 0.045; c.lineCap = "round"; c.stroke();
}

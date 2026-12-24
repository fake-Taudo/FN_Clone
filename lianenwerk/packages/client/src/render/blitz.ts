// Mündungsfeuer der Turm-Figuren.
import type { Muendung } from "../kunst/figuren/bau";
import type { Ctx } from "./art";

/** Mündungsfeuer: `q` klingt von 1 auf 0 ab, `g` ist die Größe. */
export function malBlitz(c: Ctx, m: Muendung, x: number, y: number, q: number, g: number, nr: number): void {
  const r = 9 * g * (m.k ?? 1) * (0.7 + (1 - q) * 0.6), farbe = m.farbe ?? "#FFD75A";
  c.save();
  c.translate(x, y); c.globalAlpha *= Math.min(1, q * 1.6);
  const schein = (f: string, k: number) => { const v = c.createRadialGradient(0, 0, 0, 0, 0, r * k); v.addColorStop(0, "#FFFFFF"); v.addColorStop(0.35, f); v.addColorStop(1, f.length === 7 ? f + "00" : "rgba(255,255,255,0)"); c.fillStyle = v; c.beginPath(); c.arc(0, 0, r * k, 0, 7); c.fill(); };
  switch (m.blitz) {
    case "feuer":
      schein("#FF9A2A", 1.5);
      c.fillStyle = "#FFE27A"; c.beginPath();
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + nr, w = i % 2 ? r * 0.45 : r * (0.95 + ((i * 7 + nr) % 3) * 0.18); c.lineTo(Math.cos(a) * w, Math.sin(a) * w); }
      c.closePath(); c.fill();
      c.fillStyle = "#fff"; c.beginPath(); c.arc(0, 0, r * 0.38, 0, 7); c.fill();
      break;
    case "plasma": case "strahl":
      schein(farbe, m.blitz === "strahl" ? 1.7 : 1.35);
      c.strokeStyle = farbe; c.lineWidth = 2.2; c.beginPath(); c.arc(0, 0, r * (1.5 - q * 0.6), 0, 7); c.stroke();
      break;
    case "funken":
      schein(farbe, 1);
      c.strokeStyle = farbe; c.lineWidth = 2.4; c.lineCap = "round";
      for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.42 + Math.sin(nr * 3 + i) * 0.2, w = r * (1.7 - q * 0.8); c.beginPath(); c.moveTo(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6); c.lineTo(Math.cos(a) * w, Math.sin(a) * w); c.stroke(); }
      break;
    case "blasen":
      c.fillStyle = "rgba(255,255,255,.92)"; c.strokeStyle = "rgba(70,150,190,.8)"; c.lineWidth = 1.4;
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + nr, w = r * (1.25 - q * 0.7); c.beginPath(); c.arc(Math.cos(a) * w, Math.sin(a) * w * 0.8, r * (0.24 + (i % 3) * 0.08), 0, 7); c.fill(); c.stroke(); }
      break;
    default: // Staub
      c.fillStyle = "rgba(255,255,255,.85)";
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + nr * 0.7, w = r * (1.35 - q * 0.8); c.beginPath(); c.arc(Math.cos(a) * w, Math.sin(a) * w * 0.7, r * 0.4 * (0.5 + q * 0.5), 0, 7); c.fill(); }
  }
  c.restore();
}

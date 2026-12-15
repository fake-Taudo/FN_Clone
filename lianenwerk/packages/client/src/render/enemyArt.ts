// Rostlinge: kleine, leicht tollpatschige Roboter (4.3). Jede Hülle hat Farbe UND Form.
import { INK, ball, block, ellipse, gearPath, gloss, glint, inkFill, lensEyes, polygon, rrect, rotor, shade, tracks, warnLight, wheel, type Ctx } from "./art";

export interface EnemyLook { id: string; form: string; color: string; size: number; flying: boolean; kind: "rostling" | "waechter" | "boss" }

/**
 * Zeichnet einen Rostling am Ursprung, Blick nach rechts. frame 0..3 (Räder/Rotoren/Licht).
 * size = Kollisionsradius in Welt-Einheiten.
 */
export function drawEnemy(c: Ctx, L: EnemyLook, frame: number): void {
  const s = L.size;
  const rot = (frame / 4) * Math.PI * 2;
  const light = frame % 2 === 0;
  const lw = L.kind === "boss" ? 5.5 : L.kind === "waechter" ? 5 : s > 20 ? 3.8 : 3.2;
  const col = L.color;
  c.lineJoin = "round";
  c.lineCap = "round";
  switch (L.form) {
    case "kugel": {
      // winziger Funkenball
      ball(c, 0, -s * 0.15, s * 0.82, col, lw);
      c.strokeStyle = shade(col, -0.35);
      c.lineWidth = 1.6;
      c.beginPath(); c.arc(0, -s * 0.15, s * 0.82, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
      lensEyes(c, s * 0.12, -s * 0.2, s * 0.26, s * 0.17);
      spark(c, s * 0.15, -s * 1.15, s * 0.32, frame);
      break;
    }
    case "mutter": {
      wheel(c, 0, s * 0.62, s * 0.34, rot);
      const r = s * 0.9;
      const pts: number[] = [];
      for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + (i * Math.PI) / 3; pts.push(Math.cos(a) * r, -s * 0.12 + Math.sin(a) * r * 0.92); }
      polygon(c, pts);
      inkFill(c, grad(c, col, -s, s), lw);
      ellipse(c, 0, -s * 0.12, s * 0.36, s * 0.32);
      inkFill(c, shade(col, -0.35), 2);
      gloss(c, -s * 0.6, -s * 0.85, s * 0.7, s * 0.2, 0.5);
      lensEyes(c, s * 0.05, -s * 0.18, s * 0.42, s * 0.15);
      warnLight(c, 0, -s * 1.05, s * 0.18, light);
      break;
    }
    case "spule": {
      for (const x of [-s * 0.5, s * 0.5]) wheel(c, x, s * 0.62, s * 0.28, rot);
      rrect(c, -s * 0.8, -s * 0.9, s * 1.6, s * 1.5, s * 0.35);
      inkFill(c, grad(c, col, -s, s), lw);
      c.strokeStyle = shade(col, -0.35);
      c.lineWidth = 2.2;
      for (let i = 0; i < 4; i++) { const y = -s * 0.65 + i * s * 0.32; c.beginPath(); c.moveTo(-s * 0.74, y); c.quadraticCurveTo(0, y + s * 0.12, s * 0.74, y); c.stroke(); }
      gloss(c, -s * 0.62, -s * 0.82, s * 0.22, s * 1.1, 0.45);
      lensEyes(c, s * 0.12, -s * 0.35, s * 0.36, s * 0.15);
      warnLight(c, 0, -s * 1.12, s * 0.17, light);
      break;
    }
    case "zahnrad": {
      for (const x of [-s * 0.45, s * 0.45]) wheel(c, x, s * 0.65, s * 0.28, rot);
      gearPath(c, 0, -s * 0.15, s * 0.95, s * 0.75, 7, rot * 0.25);
      inkFill(c, grad(c, col, -s, s), lw);
      ellipse(c, 0, -s * 0.15, s * 0.5, s * 0.5);
      inkFill(c, shade(col, 0.2), 2);
      lensEyes(c, s * 0.08, -s * 0.18, s * 0.24, s * 0.14);
      // Zähnchen-Mund
      c.fillStyle = "#fff";
      c.strokeStyle = INK;
      c.lineWidth = 1.5;
      rrect(c, -s * 0.18, s * 0.08, s * 0.4, s * 0.14, 2);
      c.fill(); c.stroke();
      warnLight(c, 0, -s * 1.12, s * 0.17, light);
      break;
    }
    case "rolle": {
      wheel(c, 0, s * 0.55, s * 0.5, rot);
      rrect(c, -s * 0.68, -s * 1.05, s * 1.36, s * 1.35, s * 0.6);
      inkFill(c, grad(c, col, -s, s), lw);
      gloss(c, -s * 0.5, -s * 0.95, s * 0.5, s * 0.2, 0.55);
      lensEyes(c, s * 0.1, -s * 0.45, s * 0.28, s * 0.15);
      warnLight(c, 0, -s * 1.25, s * 0.17, light);
      break;
    }
    case "tropfen": {
      for (const x of [-s * 0.4, s * 0.4]) wheel(c, x, s * 0.6, s * 0.26, rot);
      c.beginPath();
      c.moveTo(0, -s * 1.25);
      c.bezierCurveTo(s * 0.7, -s * 0.55, s * 0.95, s * 0.1, s * 0.6, s * 0.45);
      c.quadraticCurveTo(0, s * 0.75, -s * 0.6, s * 0.45);
      c.bezierCurveTo(-s * 0.95, s * 0.1, -s * 0.7, -s * 0.55, 0, -s * 1.25);
      inkFill(c, grad(c, col, -s * 1.2, s * 0.6), lw);
      gloss(c, -s * 0.45, -s * 0.6, s * 0.22, s * 0.6, 0.5);
      lensEyes(c, s * 0.08, -s * 0.05, s * 0.3, s * 0.16);
      // Pendel
      const sw = Math.sin(rot) * s * 0.25;
      c.strokeStyle = INK; c.lineWidth = 2;
      c.beginPath(); c.moveTo(0, -s * 1.2); c.lineTo(sw, -s * 1.6); c.stroke();
      ball(c, sw, -s * 1.65, s * 0.15, "#FF4D4F", 1.6);
      break;
    }
    case "doppel": {
      for (const x of [-s * 0.7, 0, s * 0.7]) wheel(c, x, s * 0.6, s * 0.26, rot);
      rrect(c, -s * 1.1, -s * 0.55, s * 2.2, s * 1.0, s * 0.35);
      inkFill(c, grad(c, col, -s * 0.6, s * 0.5), lw);
      for (const x of [-s * 0.5, s * 0.5]) {
        c.beginPath(); c.arc(x, -s * 0.5, s * 0.45, Math.PI, 0); c.closePath();
        inkFill(c, shade(col, 0.25), 2.5);
        lensEyes(c, x + s * 0.06, -s * 0.62, s * 0.16, s * 0.1);
      }
      gloss(c, -s * 0.9, -s * 0.42, s * 1.6, s * 0.14, 0.4);
      warnLight(c, 0, -s * 0.95, s * 0.16, light);
      break;
    }
    case "pfeil": {
      tracks(c, 0, s * 0.55, s * 1.9, s * 0.5, rot);
      polygon(c, [-s * 1.0, -s * 0.7, s * 1.15, -s * 0.1, -s * 1.0, s * 0.35]);
      inkFill(c, grad(c, col, -s * 0.7, s * 0.4), lw);
      c.strokeStyle = "rgba(255,255,255,0.7)";
      c.lineWidth = 2;
      for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-s * 1.6 - i * 3, -s * 0.5 + i * s * 0.3); c.lineTo(-s * 1.2 - i * 3, -s * 0.5 + i * s * 0.3); c.stroke(); }
      lensEyes(c, s * 0.15, -s * 0.2, s * 0.22, s * 0.13, "#19D3C5", 1);
      warnLight(c, -s * 0.5, -s * 0.85, s * 0.15, light);
      break;
    }
    case "gummi": {
      for (const x of [-s * 0.45, s * 0.45]) wheel(c, x, s * 0.65, s * 0.28, rot);
      ellipse(c, 0, -s * 0.2, s * 0.95, s * 0.85);
      inkFill(c, grad(c, col, -s, s * 0.7), lw);
      c.strokeStyle = shade(col, 0.25); c.lineWidth = 2.5;
      for (let i = -2; i <= 2; i++) { c.beginPath(); c.ellipse(i * s * 0.32, -s * 0.2, s * 0.08, s * 0.78, 0, 0, Math.PI * 2); c.stroke(); }
      lensEyes(c, s * 0.1, -s * 0.3, s * 0.32, s * 0.16, "#FFC93C");
      gloss(c, -s * 0.6, -s * 0.9, s * 0.6, s * 0.18, 0.35);
      break;
    }
    case "kachel": {
      for (const x of [-s * 0.5, s * 0.5]) wheel(c, x, s * 0.65, s * 0.28, rot);
      block(c, -s * 0.85, -s * 1.0, s * 1.7, s * 1.35, s * 0.25, col, s * 0.2, lw);
      c.strokeStyle = shade(col, -0.25); c.lineWidth = 1.8;
      for (let i = 1; i < 3; i++) { c.beginPath(); c.moveTo(-s * 0.85 + i * s * 0.57, -s * 0.95); c.lineTo(-s * 0.85 + i * s * 0.57, s * 0.3); c.stroke(); }
      c.beginPath(); c.moveTo(-s * 0.8, -s * 0.35); c.lineTo(s * 0.8, -s * 0.35); c.stroke();
      lensEyes(c, s * 0.1, -s * 0.62, s * 0.3, s * 0.15, "#FF7A3D");
      warnLight(c, 0, -s * 1.22, s * 0.17, light);
      break;
    }
    case "heizspirale": {
      for (const x of [-s * 0.45, s * 0.45]) wheel(c, x, s * 0.65, s * 0.28, rot);
      rrect(c, -s * 0.85, -s * 1.0, s * 1.7, s * 1.5, s * 0.45);
      inkFill(c, grad(c, col, -s, s), lw);
      c.strokeStyle = light ? "#FFE066" : "#FFB347"; c.lineWidth = 3;
      c.beginPath();
      for (let i = 0; i <= 30; i++) { const t = i / 30; const x = -s * 0.65 + t * s * 1.3; const y = s * 0.15 + Math.sin(t * Math.PI * 6) * s * 0.18; if (i === 0) c.moveTo(x, y); else c.lineTo(x, y); }
      c.stroke();
      lensEyes(c, s * 0.1, -s * 0.48, s * 0.3, s * 0.15);
      gloss(c, -s * 0.65, -s * 0.9, s * 0.5, s * 0.18, 0.45);
      break;
    }
    case "kaefer": {
      c.strokeStyle = INK; c.lineWidth = 2.5;
      for (let i = -1; i <= 1; i++) { const k = Math.sin(rot + i) * s * 0.12; c.beginPath(); c.moveTo(i * s * 0.55, s * 0.1); c.lineTo(i * s * 0.6 + k, s * 0.7); c.stroke(); }
      c.beginPath(); c.ellipse(0, -s * 0.1, s * 1.05, s * 0.85, 0, Math.PI, 0); c.lineTo(s * 1.05, s * 0.15); c.lineTo(-s * 1.05, s * 0.15); c.closePath();
      inkFill(c, grad(c, col, -s, s * 0.2), lw);
      c.strokeStyle = shade(col, -0.35); c.lineWidth = 2; c.beginPath(); c.moveTo(0, -s * 0.92); c.lineTo(0, s * 0.12); c.stroke();
      for (const [x, y] of [[-s * 0.55, -s * 0.45], [s * 0.45, -s * 0.5], [-s * 0.3, -s * 0.1], [s * 0.6, -s * 0.1]]) { ellipse(c, x, y, s * 0.07, s * 0.07); c.fillStyle = shade(col, 0.45); c.fill(); }
      gloss(c, -s * 0.75, -s * 0.75, s * 0.6, s * 0.18, 0.6);
      lensEyes(c, s * 0.75, -s * 0.1, s * 0.15, s * 0.13);
      break;
    }
    case "polster": {
      for (const x of [-s * 0.45, s * 0.45]) wheel(c, x, s * 0.65, s * 0.28, rot);
      const p = s * 0.06;
      c.beginPath();
      c.moveTo(-s * 0.9, -s * 0.2);
      c.quadraticCurveTo(-s * 1.0 - p, -s * 1.0, -s * 0.1, -s * 1.05);
      c.quadraticCurveTo(s * 1.0 + p, -s * 1.05, s * 0.95, -s * 0.2);
      c.quadraticCurveTo(s * 1.05, s * 0.5, 0, s * 0.45);
      c.quadraticCurveTo(-s * 1.05, s * 0.5, -s * 0.9, -s * 0.2);
      inkFill(c, grad(c, col, -s, s * 0.5), lw);
      c.strokeStyle = shade(col, -0.2); c.lineWidth = 1.6;
      for (const [x, y] of [[-s * 0.4, -s * 0.55], [s * 0.4, -s * 0.55], [-s * 0.4, 0], [s * 0.4, 0]]) { c.beginPath(); c.arc(x, y, s * 0.08, 0, Math.PI * 2); c.stroke(); }
      lensEyes(c, s * 0.05, -s * 0.3, s * 0.28, s * 0.14);
      gloss(c, -s * 0.6, -s * 0.9, s * 0.6, s * 0.18, 0.5);
      break;
    }
    case "block": {
      tracks(c, 0, s * 0.62, s * 1.8, s * 0.42, rot);
      block(c, -s * 0.9, -s * 1.05, s * 1.8, s * 1.4, s * 0.25, col, s * 0.12, lw);
      c.fillStyle = shade(col, 0.2);
      for (const [x, y] of [[-s * 0.6, -s * 0.8], [s * 0.3, -s * 0.2], [-s * 0.2, -s * 0.05]]) { ellipse(c, x, y, s * 0.12, s * 0.08); c.fill(); }
      lensEyes(c, s * 0.15, -s * 0.55, s * 0.32, s * 0.15, "#FF8C42");
      break;
    }
    case "glasur": {
      for (const x of [-s * 0.45, s * 0.45]) wheel(c, x, s * 0.62, s * 0.28, rot);
      c.beginPath(); c.arc(0, s * 0.1, s * 0.95, Math.PI, 0); c.closePath();
      inkFill(c, grad(c, col, -s, s * 0.2), lw);
      c.fillStyle = shade(col, 0.35);
      for (const x of [-s * 0.6, -s * 0.1, s * 0.45]) { rrect(c, x, -s * 0.05, s * 0.16, s * 0.32, s * 0.08); c.fill(); }
      gloss(c, -s * 0.65, -s * 0.7, s * 0.55, s * 0.22, 0.75);
      glint(c, s * 0.45, -s * 0.55, s * 0.1);
      lensEyes(c, s * 0.1, -s * 0.3, s * 0.3, s * 0.15);
      break;
    }
    case "bast": {
      for (const x of [-s * 0.45, s * 0.45]) wheel(c, x, s * 0.65, s * 0.28, rot);
      rrect(c, -s * 0.85, -s * 1.0, s * 1.7, s * 1.5, s * 0.5);
      inkFill(c, grad(c, col, -s, s), lw);
      c.strokeStyle = shade(col, -0.35); c.lineWidth = 2;
      for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * s * 0.25 - s * 0.2, -s * 0.95); c.lineTo(i * s * 0.25 + s * 0.2, s * 0.45); c.stroke(); }
      c.strokeStyle = "#B8C0CC"; c.lineWidth = 1.6;
      for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * s * 0.25 + s * 0.2, -s * 0.95); c.lineTo(i * s * 0.25 - s * 0.2, s * 0.45); c.stroke(); }
      rrect(c, -s * 0.55, -s * 0.6, s * 1.1, s * 0.35, s * 0.15);
      inkFill(c, "#2c3a1e", 2);
      lensEyes(c, 0, -s * 0.43, s * 0.3, s * 0.12);
      break;
    }
    case "drohne": {
      rrect(c, -s * 0.55, -s * 0.5, s * 1.1, s * 0.9, s * 0.35);
      inkFill(c, grad(c, "#2FBF71", -s * 0.5, s * 0.4), lw);
      lensEyes(c, s * 0.05, -s * 0.12, s * 0.22, s * 0.11);
      c.strokeStyle = INK; c.lineWidth = 3;
      c.beginPath(); c.moveTo(-s * 1.0, -s * 1.0); c.lineTo(s * 1.0, -s * 1.0); c.stroke();
      rrect(c, -s * 0.7, -s * 1.3, s * 1.4, s * 0.5, s * 0.2);
      inkFill(c, grad(c, col, -s * 1.3, -s * 0.8), lw);
      for (const x of [-s * 1.0, s * 1.0]) { c.beginPath(); c.moveTo(x, -s * 1.0); c.lineTo(x, -s * 1.35); c.stroke(); rotor(c, x, -s * 1.4, s * 0.55, rot * 3 + x); }
      c.strokeStyle = INK; c.lineWidth = 2;
      c.beginPath(); c.moveTo(-s * 0.3, -s * 0.8); c.lineTo(-s * 0.2, -s * 0.5); c.moveTo(s * 0.3, -s * 0.8); c.lineTo(s * 0.2, -s * 0.5); c.stroke();
      warnLight(c, 0, -s * 1.45, s * 0.14, light);
      break;
    }
    case "rotor": {
      ellipse(c, 0, -s * 0.3, s * 1.0, s * 0.75);
      inkFill(c, grad(c, col, -s, s * 0.5), lw);
      rrect(c, s * 0.6, -s * 0.55, s * 0.8, s * 0.25, s * 0.1);
      inkFill(c, shade(col, -0.2), 2.5);
      rotor(c, 0, -s * 1.15, s * 1.25, rot * 2);
      c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -s * 1.05); c.lineTo(0, -s * 0.9); c.stroke();
      lensEyes(c, s * 0.25, -s * 0.35, s * 0.3, s * 0.16);
      gloss(c, -s * 0.7, -s * 0.85, s * 0.7, s * 0.2, 0.5);
      // Bauchluke mit zwei Drohnen-Lichtern
      for (const x of [-s * 0.35, s * 0.05]) { ellipse(c, x, s * 0.12, s * 0.12, s * 0.08); c.fillStyle = light ? "#4CC9F0" : "#277DA1"; c.fill(); }
      break;
    }
    case "reparatur": {
      ellipse(c, 0, -s * 0.4, s * 0.85, s * 0.6);
      inkFill(c, grad(c, col, -s, s * 0.2), lw);
      c.fillStyle = "#fff";
      rrect(c, -s * 0.12, -s * 0.75, s * 0.24, s * 0.6, 2); c.fill();
      rrect(c, -s * 0.3, -s * 0.57, s * 0.6, s * 0.24, 2); c.fill();
      // Schraubenschlüssel-Arm
      c.strokeStyle = INK; c.lineWidth = 3;
      c.beginPath(); c.moveTo(s * 0.7, -s * 0.2); c.lineTo(s * 1.15, s * 0.25); c.stroke();
      c.strokeStyle = "#B8C0CC"; c.lineWidth = 2; c.beginPath(); c.moveTo(s * 0.7, -s * 0.2); c.lineTo(s * 1.15, s * 0.25); c.stroke();
      c.beginPath(); c.arc(s * 1.2, s * 0.3, s * 0.16, 0.6, Math.PI * 1.8); c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
      for (const x of [-s * 0.75, s * 0.75]) rotor(c, x, -s * 1.05, s * 0.45, rot * 3 + x);
      lensEyes(c, s * 0.3, -s * 0.35, s * 0.15, s * 0.1);
      break;
    }
    case "aegis": {
      for (const x of [-s * 0.45, s * 0.45]) wheel(c, x, s * 0.65, s * 0.3, rot);
      rrect(c, -s * 0.85, -s * 0.9, s * 1.7, s * 1.35, s * 0.4);
      inkFill(c, grad(c, col, -s, s * 0.5), lw);
      c.beginPath(); c.arc(0, -s * 0.95, s * 0.55, Math.PI, 0); c.closePath();
      inkFill(c, "#CAF0F8", 2.5);
      c.strokeStyle = "rgba(25,211,197,0.8)"; c.lineWidth = 2;
      c.beginPath(); c.arc(0, -s * 0.95, s * 0.8 + (light ? 2 : 0), Math.PI * 1.1, Math.PI * 1.9); c.stroke();
      lensEyes(c, s * 0.08, -s * 0.4, s * 0.3, s * 0.15);
      break;
    }
    case "emitter": {
      for (const x of [-s * 0.45, s * 0.45]) wheel(c, x, s * 0.65, s * 0.28, rot);
      rrect(c, -s * 0.8, -s * 0.85, s * 1.6, s * 1.3, s * 0.5);
      inkFill(c, grad(c, col, -s, s * 0.5), lw);
      c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, -s * 0.85); c.lineTo(0, -s * 1.3); c.stroke();
      c.beginPath(); c.ellipse(0, -s * 1.35, s * 0.5, s * 0.18, 0, 0, Math.PI); c.closePath();
      inkFill(c, shade(col, 0.4), 2);
      c.strokeStyle = light ? "rgba(199,125,255,0.9)" : "rgba(199,125,255,0.4)"; c.lineWidth = 2;
      for (let i = 1; i <= 2; i++) { c.beginPath(); c.arc(0, -s * 1.4, s * 0.3 * i + 2, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
      lensEyes(c, s * 0.08, -s * 0.35, s * 0.3, s * 0.15, "#E0AAFF");
      break;
    }
    case "magnet": {
      for (const x of [-s * 0.45, s * 0.45]) wheel(c, x, s * 0.65, s * 0.3, rot);
      rrect(c, -s * 0.85, -s * 0.8, s * 1.7, s * 1.25, s * 0.35);
      inkFill(c, grad(c, "#8D99AE", -s, s * 0.5), lw);
      c.lineWidth = s * 0.38; c.strokeStyle = INK;
      c.beginPath(); c.arc(0, -s * 0.95, s * 0.55, Math.PI, 0); c.stroke();
      c.lineWidth = s * 0.26; c.strokeStyle = col;
      c.beginPath(); c.arc(0, -s * 0.95, s * 0.55, Math.PI, 0); c.stroke();
      c.fillStyle = "#e9ecef";
      for (const x of [-s * 0.55, s * 0.55]) { rrect(c, x - s * 0.14, -s * 1.0, s * 0.28, s * 0.18, 2); c.fill(); }
      lensEyes(c, s * 0.08, -s * 0.3, s * 0.3, s * 0.15);
      break;
    }
    case "feder": {
      c.strokeStyle = INK; c.lineWidth = 2.5;
      c.beginPath();
      const k = Math.sin(rot) * s * 0.1;
      for (let i = 0; i <= 16; i++) { const t = i / 16; const x = Math.sin(t * Math.PI * 8) * s * 0.35; const y = s * 0.75 - t * (s * 0.55 + k); if (i === 0) c.moveTo(x, y); else c.lineTo(x, y); }
      c.stroke();
      ellipse(c, 0, s * 0.8, s * 0.45, s * 0.12); inkFill(c, "#555a78", 2);
      ball(c, 0, -s * 0.45 - k, s * 0.72, col, lw);
      lensEyes(c, s * 0.08, -s * 0.5 - k, s * 0.26, s * 0.14);
      warnLight(c, 0, -s * 1.25 - k, s * 0.15, light);
      break;
    }
    case "mutterschiff": {
      tracks(c, 0, s * 0.62, s * 1.9, s * 0.45, rot);
      ellipse(c, 0, -s * 0.25, s * 1.1, s * 0.9);
      inkFill(c, grad(c, col, -s, s * 0.6), lw);
      c.strokeStyle = shade(col, -0.35); c.lineWidth = 2;
      for (const x of [-s * 0.55, 0, s * 0.55]) { ellipse(c, x, s * 0.1, s * 0.18, s * 0.14); c.fillStyle = shade(col, -0.2); c.fill(); c.stroke(); }
      lensEyes(c, s * 0.25, -s * 0.55, s * 0.28, s * 0.15);
      gloss(c, -s * 0.8, -s * 0.95, s * 0.8, s * 0.2, 0.45);
      warnLight(c, -s * 0.2, -s * 1.15, s * 0.16, light);
      break;
    }
    case "walze":
    case "titan": {
      const big = L.form === "titan";
      // Walzentrommel vorn, Kabine hinten
      block(c, -s * 1.0, -s * 1.1, s * 1.2, s * 1.0, s * 0.2, col, s * 0.15, lw);
      lensEyes(c, -s * 0.35, -s * 0.75, s * 0.22, s * 0.13);
      warnLight(c, -s * 0.4, -s * 1.32, s * 0.15, light);
      ellipse(c, s * 0.45, s * 0.05, s * 0.7, s * 0.62);
      const g = c.createLinearGradient(0, -s * 0.6, 0, s * 0.7);
      g.addColorStop(0, "#c9cfdb"); g.addColorStop(0.5, "#8D99AE"); g.addColorStop(1, "#5c677d");
      inkFill(c, g, lw);
      c.strokeStyle = "rgba(43,45,66,0.5)"; c.lineWidth = 1.8;
      for (let i = 0; i < 4; i++) { const a = rot + i * 0.8; const x = s * 0.45 + Math.cos(a) * s * 0.55; c.beginPath(); c.moveTo(x, -s * 0.5); c.lineTo(x, s * 0.6); c.stroke(); }
      wheel(c, -s * 0.6, s * 0.45, s * 0.3, rot);
      if (big) { c.fillStyle = "#F2C14E"; for (const x of [-s * 0.85, -s * 0.25]) { ellipse(c, x, -s * 0.2, s * 0.08, s * 0.08); c.fill(); } }
      break;
    }
    case "schaltkasten": {
      for (const x of [-s * 0.5, s * 0.5]) wheel(c, x, s * 0.65, s * 0.3, rot);
      block(c, -s * 0.9, -s * 1.1, s * 1.8, s * 1.45, s * 0.22, col, s * 0.15, lw);
      for (let i = 0; i < 3; i++) {
        const x = -s * 0.55 + i * s * 0.55;
        rrect(c, x - s * 0.1, -s * 0.35, s * 0.2, s * 0.4, 2); inkFill(c, "#e9ecef", 1.5);
        ellipse(c, x, (i + frame) % 2 ? -s * 0.3 : 0, s * 0.09, s * 0.09); inkFill(c, "#FF4D4F", 1.2);
      }
      lensEyes(c, s * 0.1, -s * 0.75, s * 0.3, s * 0.13, "#FFC93C");
      warnLight(c, 0, -s * 1.32, s * 0.16, light);
      break;
    }
    default:
      drawBigUnit(c, L, frame, rot, light, lw);
  }
}

function drawBigUnit(c: Ctx, L: EnemyLook, frame: number, rot: number, light: boolean, lw: number): void {
  const s = L.size;
  const col = L.color;
  if (L.flying) {
    // Schwebende Großform (z. B. Netzweber): Spinnenkörper mit Rotoren
    c.strokeStyle = INK; c.lineWidth = 3.5;
    for (let i = 0; i < 4; i++) {
      const a = -0.4 + i * 0.27 + Math.sin(rot + i) * 0.05;
      for (const sgn of [-1, 1]) {
        c.beginPath(); c.moveTo(0, -s * 0.2);
        c.quadraticCurveTo(sgn * s * 1.0, -s * (0.9 - a), sgn * s * (1.3 + i * 0.12), s * (0.2 + a * 0.4)); c.stroke();
      }
    }
    ellipse(c, 0, -s * 0.3, s * 0.85, s * 0.7);
    inkFill(c, grad(c, col, -s, s * 0.5), lw);
    for (const x of [-s * 0.8, s * 0.8]) rotor(c, x, -s * 1.05, s * 0.5, rot * 2 + x);
    lensEyes(c, 0, -s * 0.35, s * 0.3, s * 0.16, "#FF4D4F");
    gloss(c, -s * 0.55, -s * 0.8, s * 0.6, s * 0.18, 0.5);
    return;
  }
  tracks(c, 0, s * 0.55, s * 2.1, s * 0.5, rot);
  block(c, -s * 1.05, -s * 1.25, s * 2.1, s * 1.6, s * 0.28, col, s * 0.22, lw);
  // Visier
  rrect(c, -s * 0.7, -s * 0.95, s * 1.4, s * 0.45, s * 0.2);
  inkFill(c, "#1d1f30", 2.5);
  lensEyes(c, 0, -s * 0.72, s * 0.4, s * 0.15, L.kind === "boss" ? "#FF4D4F" : "#19D3C5");
  gearPath(c, -s * 0.6, -s * 0.05, s * 0.25, s * 0.18, 6, rot);
  inkFill(c, "#F2C14E", 2);
  gearPath(c, s * 0.6, -s * 0.05, s * 0.25, s * 0.18, 6, -rot);
  inkFill(c, "#E0863C", 2);
  if (L.form === "koenigswalze" || L.kind === "boss") {
    // Krone / Aufsatz
    polygon(c, [-s * 0.55, -s * 1.25, -s * 0.45, -s * 1.7, -s * 0.2, -s * 1.42, 0, -s * 1.8, s * 0.2, -s * 1.42, s * 0.45, -s * 1.7, s * 0.55, -s * 1.25]);
    inkFill(c, "#F2C14E", 3);
    glint(c, 0, -s * 1.55, s * 0.07);
  } else {
    warnLight(c, 0, -s * 1.45, s * 0.2, light);
  }
  if (frame >= 0) gloss(c, -s * 0.9, -s * 1.15, s * 0.8, s * 0.16, 0.4);
}

function spark(c: Ctx, x: number, y: number, r: number, frame: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(frame * 0.6);
  c.fillStyle = frame % 2 ? "#FFE066" : "#FFC93C";
  c.strokeStyle = INK;
  c.lineWidth = 1.6;
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rr = i % 2 ? r * 0.45 : r;
    if (i === 0) c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  c.closePath();
  c.fill();
  c.stroke();
  c.restore();
}

function grad(c: Ctx, col: string, y0: number, y1: number): CanvasGradient {
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, shade(col, 0.3));
  g.addColorStop(0.45, col);
  g.addColorStop(1, shade(col, -0.22));
  return g;
}

/** Höhe über dem Boden, in der Flieger schweben (0,3 Zellen). */
export const FLY_HEIGHT = 15;

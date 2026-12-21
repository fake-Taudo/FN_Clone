// Qualitätsautomatik (18): Läuft das Spiel 3 s lang unter 40 FPS, sinkt die Auflösung eine Stufe
// (2 → 1,5 → 1-fache Pixeldichte, soweit das Gerät mehr hat) und die Partikeldichte um 0,3 (nie unter 0,4).
// Mit fester Qualität in den Einstellungen bleibt alles, wie es ist.

export interface AutoQuality {
  /** Sekunden in Folge unter der Grenze (in Schritten von 0,5 s gemessen). */
  slowT: number;
  /** Obergrenze der Pixeldichte. */
  dprCap: number;
  /** Faktor auf die Partikeldichte. */
  density: number;
}

export const AUTO_QUALITY = { fps: 40, seconds: 3, window: 0.5, densityStep: 0.3, densityMin: 0.4 } as const;

/**
 * Verarbeitet eine Messung über ein Fenster von 0,5 s. `deviceDpr` ist die Pixeldichte des Geräts: Die nächste
 * Stufe richtet sich nach der tatsächlich genutzten Auflösung, sonst bliebe die erste Senkung auf Geräten mit
 * kleiner Pixeldichte wirkungslos. Gibt true zurück, wenn die Qualität gesenkt wurde.
 */
export function autoQualityStep(s: AutoQuality, fps: number, enabled: boolean, deviceDpr: number): boolean {
  s.slowT = fps < AUTO_QUALITY.fps ? s.slowT + AUTO_QUALITY.window : 0;
  const used = Math.min(Math.max(1, deviceDpr), s.dprCap);
  if (!enabled || s.slowT < AUTO_QUALITY.seconds) return false;
  if (used <= 1 && s.density <= AUTO_QUALITY.densityMin) return false; // nichts mehr zu senken
  s.slowT = 0;
  if (used > 1) s.dprCap = used > 2 ? 2 : used > 1.5 ? 1.5 : 1;
  s.density = Math.max(AUTO_QUALITY.densityMin, s.density - AUTO_QUALITY.densityStep);
  return true;
}

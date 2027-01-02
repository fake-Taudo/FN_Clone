// Freies Platzieren: Der Turm steht auf den Pixel genau dort, wo man ihn hinschiebt, ohne Raster.
// Passt er beim Loslassen nicht, bleibt er schweben. Danach gilt jede Berührung auf dem Bild ihm:
// Wischen schiebt ihn um genau denselben Weg weiter (er springt nicht zum Finger, der also nichts verdeckt),
// ein kurzer Tipp setzt ihn auf die getippte Stelle.

/** So kurz und ruhig ist ein Tipp; alles andere schiebt. */
const TIPP_MS = 220, TIPP_PX = 8;

export function istTipp(ms: number, px: number): boolean { return ms < TIPP_MS && px < TIPP_PX; }

export interface Feld { x0: number; y0: number; x1: number; y1: number }

/** Neuer Ort nach einem Wisch um (dx, dy) Felder; der Turm bleibt dabei immer im sichtbaren Teil der Karte. */
export function verschoben(von: readonly [number, number], dx: number, dy: number, f: Feld): [number, number] {
  return [Math.max(f.x0, Math.min(f.x1, von[0] + dx)), Math.max(f.y0, Math.min(f.y1, von[1] + dy))];
}

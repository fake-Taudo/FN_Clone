// Freies Platzieren: Der Turm steht auf den Pixel genau dort, wo man ihn hinschiebt, ohne Raster.
// Passt er beim Loslassen nicht, bleibt er schweben. Danach gilt jede Berührung auf dem Bild ihm:
// Wischen schiebt ihn weiter, aber langsamer als den Finger (er springt nicht zum Finger, der also nichts verdeckt),
// ein kurzer Tipp setzt ihn auf die getippte Stelle.

/** So kurz und ruhig ist ein Tipp; alles andere schiebt. */
const TIPP_MS = 220, TIPP_PX = 8;

/** So viel vom Weg des Fingers macht der Turm mit: 0,5 = zwei Felder wischen für ein Feld. Kleiner = feiner. */
export const SCHUB = 0.5;

export function istTipp(ms: number, px: number): boolean { return ms < TIPP_MS && px < TIPP_PX; }

export interface Feld { x0: number; y0: number; x1: number; y1: number }

/** Neuer Ort, wenn der Finger (dx, dy) Felder gewischt hat; der Turm bleibt dabei immer im sichtbaren Teil der Karte. */
export function verschoben(von: readonly [number, number], dx: number, dy: number, f: Feld): [number, number] {
  return [Math.max(f.x0, Math.min(f.x1, von[0] + dx * SCHUB)), Math.max(f.y0, Math.min(f.y1, von[1] + dy * SCHUB))];
}

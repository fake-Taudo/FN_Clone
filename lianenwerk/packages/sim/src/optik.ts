// Kennzahl für das Aussehen eines Geschosses: Turm, Ausbau und Sorte in einer Zahl (für Zustandsbild und Netz).
import type { PathId } from "./types";

/** Sorten von Geschossen eines Turms. */
export const SCHUSS = { normal: 0, rakete: 1, kugel: 2, super: 3, plasma: 4, splitter: 5, waffe2: 6, waffe3: 7, waffe4: 8, begleiter: 9, himmel: 10, monster: 11 } as const;

/** Turmnummer (Helden ab 101) + 200 · Ausbau (0–215) + 43200 · Sorte. */
export function schussOptik(id: string, l?: Record<PathId, number>, sorte = 0): number {
  const nr = (Number(id.slice(1)) || 0) + (id[0] === "H" ? 100 : 0);
  return nr + 200 * ((l && nr < 100 ? l.A * 36 + l.B * 6 + l.C : 0) + 216 * sorte);
}

export function schussTeile(look: number): { id: string; l: Record<PathId, number>; sorte: number } {
  const nr = look % 200, q = (look - nr) / 200, a = q % 216;
  return { id: (nr > 100 ? "H" : "T") + String(nr % 100).padStart(2, "0"), l: { A: Math.floor(a / 36), B: Math.floor(a / 6) % 6, C: a % 6 }, sorte: Math.floor(q / 216) };
}

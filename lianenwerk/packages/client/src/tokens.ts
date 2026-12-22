// Farben, die auch das Canvas braucht. Führend ist styles/tokens.css; tests/ui/tokens.test.ts prüft, dass beide übereinstimmen.
import type { PathId } from "@sim/types";

/** Pfadfarben: A Türkis, B Orange, C Violett (überall gleich: Turmgrafik, Panel, Werkbuch, Statistik). */
export const PATH_COLOR: Record<PathId, string> = { A: "#00C7BE", B: "#FF9500", C: "#AF52DE" };

/** Dieselben Farben als CSS-Variablen für die DOM-Oberfläche. */
export const PATH_VAR: Record<PathId, string> = { A: "var(--c-path-a)", B: "var(--c-path-b)", C: "var(--c-path-c)" };

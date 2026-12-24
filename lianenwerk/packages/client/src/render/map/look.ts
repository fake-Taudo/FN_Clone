// Darstellung je Kartenstil (10.1: eigene Palette, eigene Deko). Die Farben kommen aus der Karten-Palette,
// hier steht nur, WIE Boden und Weg gezeichnet werden.
import type { MapDef, MapStyle } from "@sim/types";

export type GroundKind = "gras" | "sand" | "stein" | "asche" | "moor" | "metall" | "schnee" | "all" | "fels" | "pflaster" | "laub";
export type PathKind = "erde" | "kies" | "pflaster" | "metall" | "sand" | "schnee" | "stein" | "holz" | "neon";

export interface MapLook {
  ground: GroundKind;
  path: PathKind;
  /** Randabdunklung (Blätterdach, Rauch, Höhlenwand …). */
  edge: string;
  edgeA: number;
  /** Lichttupfer auf dem Boden. */
  sun: string | null;
  /** Grasbüschel und Blättchen. */
  tufts: number;
  /** Nacht/Höhle: Abdunklung über der Szene, in die Lichter Löcher schneiden (0 = Tag). */
  night: number;
  /** Farbe der Weichen-Schilder und Markierungen. */
  sign: string;
}

const L: Record<MapStyle, MapLook> = {
  dschungel: { ground: "gras", path: "erde", edge: "#0A321E", edgeA: 0.28, sun: "#FFFAC8", tufts: 520, night: 0, sign: "#F2C14E" },
  dorf: { ground: "gras", path: "kies", edge: "#0A321E", edgeA: 0.2, sun: "#FFF4C8", tufts: 420, night: 0, sign: "#E0863C" },
  lagune: { ground: "sand", path: "holz", edge: "#7A5A2A", edgeA: 0.12, sun: "#FFFFFF", tufts: 0, night: 0, sign: "#FF8A7A" },
  tempel: { ground: "stein", path: "pflaster", edge: "#1E2A1A", edgeA: 0.3, sun: "#FFF1B0", tufts: 160, night: 0, sign: "#F2C14E" },
  vulkan: { ground: "asche", path: "metall", edge: "#1A0A08", edgeA: 0.42, sun: null, tufts: 0, night: 0, sign: "#FFC93C" },
  moor: { ground: "moor", path: "erde", edge: "#0E1A14", edgeA: 0.4, sun: null, tufts: 260, night: 0, sign: "#C6F27A" },
  zahnrad: { ground: "metall", path: "metall", edge: "#2A2018", edgeA: 0.3, sun: "#FFE2A0", tufts: 0, night: 0, sign: "#F2C14E" },
  schnee: { ground: "schnee", path: "schnee", edge: "#5A7AA8", edgeA: 0.22, sun: "#FFFFFF", tufts: 0, night: 0, sign: "#F2C14E" },
  wueste: { ground: "sand", path: "sand", edge: "#8A5A2A", edgeA: 0.18, sun: "#FFF4D0", tufts: 0, night: 0, sign: "#D9703C" },
  orbit: { ground: "all", path: "neon", edge: "#0A0820", edgeA: 0.45, sun: null, tufts: 0, night: 0, sign: "#19D3C5" },
  hoehle: { ground: "fels", path: "stein", edge: "#05091A", edgeA: 0.55, sun: null, tufts: 0, night: 0.32, sign: "#19D3C5" },
  mangrove: { ground: "gras", path: "erde", edge: "#2A1A20", edgeA: 0.26, sun: "#FFD0B0", tufts: 300, night: 0, sign: "#FF9E7A" },
  nachtmarkt: { ground: "pflaster", path: "pflaster", edge: "#0A0F22", edgeA: 0.45, sun: null, tufts: 0, night: 0.38, sign: "#FFC93C" },
  schrott: { ground: "asche", path: "metall", edge: "#140E0C", edgeA: 0.38, sun: "#FFE8B0", tufts: 0, night: 0, sign: "#F2C14E" },
  krone: { ground: "laub", path: "holz", edge: "#0A3A20", edgeA: 0.25, sun: "#FFE08A", tufts: 0, night: 0, sign: "#FFE08A" },
  klippe: { ground: "fels", path: "kies", edge: "#28324A", edgeA: 0.3, sun: "#FFFFFF", tufts: 220, night: 0, sign: "#FF4D4F" },
  // Gemalte Szenen (map/szene): Boden und Weg kommen von dort, hier stehen nur Schilder- und Randfarben.
  wiese: { ground: "gras", path: "pflaster", edge: "#1E4A0C", edgeA: 0.2, sun: "#FFFAC8", tufts: 0, night: 0, sign: "#F2C14E" },
  bach: { ground: "gras", path: "pflaster", edge: "#1E4A0C", edgeA: 0.2, sun: "#FFFAC8", tufts: 0, night: 0, sign: "#F59A23" },
  herbst: { ground: "laub", path: "pflaster", edge: "#5A3408", edgeA: 0.2, sun: "#FFE9A0", tufts: 0, night: 0, sign: "#F6921E" },
  western: { ground: "sand", path: "kies", edge: "#6B3A12", edgeA: 0.18, sun: "#FFE9B8", tufts: 0, night: 0, sign: "#EBC22F" },
  nachtwald: { ground: "moor", path: "erde", edge: "#021613", edgeA: 0.4, sun: null, tufts: 0, night: 0, sign: "#5FF0DC" },
  hauptwerk: { ground: "metall", path: "metall", edge: "#140A0E", edgeA: 0.45, sun: null, tufts: 0, night: 0, sign: "#F2C14E" },
};

export function lookOf(def: MapDef): MapLook {
  return L[def.stil] || L.dschungel;
}

/** Palettenfarbe mit Ersatz. */
export function pal(def: MapDef, key: string, fallback: string): string {
  return def.palette[key] || fallback;
}

// Alle Karten (data/maps). Explizite Importe, damit Vite, Vitest und tsx sie gleich laden.
import M01 from "@data/maps/M01.json";
import M02 from "@data/maps/M02.json";
import M03 from "@data/maps/M03.json";
import M04 from "@data/maps/M04.json";
import M05 from "@data/maps/M05.json";
import M06 from "@data/maps/M06.json";
import M07 from "@data/maps/M07.json";
import M08 from "@data/maps/M08.json";
import M09 from "@data/maps/M09.json";
import M10 from "@data/maps/M10.json";
import M11 from "@data/maps/M11.json";
import M12 from "@data/maps/M12.json";
import M13 from "@data/maps/M13.json";
import M14 from "@data/maps/M14.json";
import M15 from "@data/maps/M15.json";
import M16 from "@data/maps/M16.json";
import M17 from "@data/maps/M17.json";
import M18 from "@data/maps/M18.json";
import M19 from "@data/maps/M19.json";
import M20 from "@data/maps/M20.json";
import M22 from "@data/maps/M22.json";
import M26 from "@data/maps/M26.json";
import M31 from "@data/maps/M31.json";
import type { MapDef } from "./types";

/** Alle Karten in Spielreihenfolge. */
export const ALL_MAPS: MapDef[] = [M01, M02, M03, M04, M05, M06, M07, M08, M09, M10, M11, M12, M13, M14, M15, M16, M17, M18, M19, M20, M22, M26, M31] as unknown as MapDef[];

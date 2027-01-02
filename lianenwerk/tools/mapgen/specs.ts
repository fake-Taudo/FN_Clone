// Alle Karten in Zellen (32 × 18), geordnet nach Nummer. Beschrieben sind sie nach Landschaft in den
// Dateien specs-*.ts; daraus baut `npm run maps:gen` die Dateien in data/maps.
import type { MapSpec } from "./lib";
import { SPECS_BESONDERS } from "./specs-besonders";
import { SPECS_GRUEN } from "./specs-gruen";
import { SPECS_INDUSTRIE } from "./specs-industrie";
import { SPECS_NEU } from "./specs-neu";
import { SPECS_RAND } from "./specs-rand";
import { SPECS_RAND2 } from "./specs-rand2";
import { SPECS_RAND3 } from "./specs-rand3";
import { SPECS_RAND4 } from "./specs-rand4";
import { SPECS_TROCKEN } from "./specs-trocken";

export const SPECS: MapSpec[] = [...SPECS_NEU, ...SPECS_GRUEN, ...SPECS_TROCKEN, ...SPECS_INDUSTRIE, ...SPECS_BESONDERS, ...SPECS_RAND, ...SPECS_RAND2, ...SPECS_RAND3, ...SPECS_RAND4].sort((a, b) => a.id.localeCompare(b.id));

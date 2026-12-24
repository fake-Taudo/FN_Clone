// Solo-Spielstände (16.1/16.2): höchstens einer je Karte und Modus („spielstand:M05:schwer“), also bis zu 60.
import { ALL_MAPS } from "@sim/maps";
import { SAVE_VERSION, migrateSave, passeKarteAn, type SaveState } from "@sim/save";
import type { ModeDef } from "@sim/types";
import type { SaveResult, Store } from "./storage";

export const SAVE_PREFIX = "spielstand:";
export { SAVE_VERSION };

export interface SaveFile {
  schemaVersion: number;
  /** Zeitpunkt des Speicherns (ISO). */
  datum: string;
  karte: string;
  modus: ModeDef["id"];
  runde: number;
  leben: number;
  /** Echte Spielzeit in Sekunden (ohne Pausen). */
  dauer: number;
  state: SaveState;
}

const KEY_RE = /^spielstand:(M\d\d):(leicht|mittel|schwer)$/;

export const saveKey = (map: string, mode: string): string => `${SAVE_PREFIX}${map}:${mode}`;
export const isSaveKey = (name: string): boolean => KEY_RE.test(name);

export function writeSave(store: Store, state: SaveState, dauer: number, now = new Date()): SaveResult {
  const f: SaveFile = {
    schemaVersion: SAVE_VERSION,
    datum: now.toISOString(),
    karte: state.opts.mapId,
    modus: state.opts.modeId as ModeDef["id"],
    runde: state.round,
    leben: state.lives,
    dauer: Math.max(0, Math.round(dauer)),
    state,
  };
  return store.write(saveKey(f.karte, f.modus), f);
}

/** Liest einen Spielstand; unbrauchbare oder neuere Stände gelten als nicht vorhanden, ältere werden angehoben. */
export function readSave(store: Store, map: string, mode: string): SaveFile | null {
  const f = store.read<SaveFile>(saveKey(map, mode));
  return valid(f, map, mode) ? { ...f, state: passeKarteAn(migrateSave(f.state), ALL_MAPS.find((m) => m.id === map)?.fassung ?? 1) } : null;
}

function valid(f: SaveFile | null, map: string, mode: string): f is SaveFile {
  return !!f && typeof f === "object" && f.schemaVersion >= 1 && f.schemaVersion <= SAVE_VERSION && f.karte === map && f.modus === mode
    && typeof f.runde === "number" && typeof f.datum === "string" && !!f.state && typeof f.state === "object";
}

/** Alle Spielstände, der neueste zuerst. */
export function listSaves(store: Store): SaveFile[] {
  const out: SaveFile[] = [];
  for (const n of store.names()) {
    const m = KEY_RE.exec(n);
    if (!m) continue;
    const f = readSave(store, m[1], m[2]);
    if (f) out.push(f);
  }
  return out.sort((a, b) => b.datum.localeCompare(a.datum));
}

export function deleteSave(store: Store, map: string, mode: string): void { store.remove(saveKey(map, mode)); }

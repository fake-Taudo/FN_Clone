// Solo-Spielstände (16.1/16.2): höchstens einer je Karte und Spielart („spielstand:M05:schwer“). „Standard“ heißt wie seine Schwierigkeit.
import { ALL_MAPS } from "@sim/maps";
import { SAVE_VERSION, migrateSave, passeKarteAn, type SaveState } from "@sim/save";
import { spielart } from "@sim/spielarten";
import { affenBilanz, type AffenBilanz } from "@sim/stats";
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
  /** Spielart; fehlt in älteren Ständen (= Standard). */
  art?: string;
  /** Im Freispiel nach dem Sieg. */
  frei?: boolean;
  /** Für so viele Runden gab es schon XP (eine verlorene Runde wird wiederholt). */
  bezahlt?: number;
  /** Wiederholte Runde: So viel Affengeld (goldener Ballon, Boss) wurde für sie schon gutgeschrieben. */
  vorab?: number;
  /** Freies Spiel: So viel Spielzeit, so viele Schichten und so viel Leistung je Affe stehen schon in der Gesamtstatistik.
   *  Fehlt `affen`, zählt der gespeicherte Stand selbst. */
  gezaehlt?: { dauer: number; huellen: number; affen?: AffenBilanz };
  runde: number;
  leben: number;
  /** Echte Spielzeit in Sekunden (ohne Pausen). */
  dauer: number;
  state: SaveState;
}

const KEY_RE = /^spielstand:(M\d\d):([a-zA-Z-]+)$/;

export const saveKey = (map: string, art: string): string => `${SAVE_PREFIX}${map}:${art}`;
export const isSaveKey = (name: string): boolean => !!spielart(KEY_RE.exec(name)?.[2] ?? "");
/** Spielart eines Spielstands. */
export const artVon = (f: Pick<SaveFile, "modus" | "art">): string => f.art ?? f.modus;

/** Leistung aller Affen in einem Spielstand, auch der verkauften. */
export const standBilanz = (s: SaveState): AffenBilanz => affenBilanz([...(s.stats.archiv ?? []), ...s.towers]);

export function writeSave(store: Store, state: SaveState, dauer: number, now = new Date(), bezahlt = 0, gezaehlt?: SaveFile["gezaehlt"], vorab = 0): SaveResult {
  const art = state.opts.artId ?? state.opts.modeId, f: SaveFile = {
    schemaVersion: SAVE_VERSION,
    datum: now.toISOString(),
    karte: state.opts.mapId,
    modus: state.opts.modeId as ModeDef["id"],
    ...(art === state.opts.modeId ? {} : { art }),
    ...(state.opts.frei ? { frei: true } : {}),
    ...(bezahlt ? { bezahlt } : {}),
    ...(gezaehlt ? { gezaehlt } : {}),
    ...(vorab ? { vorab } : {}),
    runde: state.round,
    leben: state.lives,
    dauer: Math.max(0, Math.round(dauer)),
    state,
  };
  return store.write(saveKey(f.karte, art), f);
}

/** Liest einen Spielstand; unbrauchbare oder neuere Stände gelten als nicht vorhanden, ältere werden angehoben. */
export function readSave(store: Store, map: string, art: string): SaveFile | null {
  const f = store.read<SaveFile>(saveKey(map, art));
  return valid(f, map, art) ? { ...f, state: passeKarteAn(migrateSave(f.state), ALL_MAPS.find((m) => m.id === map)?.fassung ?? 1) } : null;
}

function valid(f: SaveFile | null, map: string, art: string): f is SaveFile {
  return !!f && typeof f === "object" && f.schemaVersion >= 1 && f.schemaVersion <= SAVE_VERSION && f.karte === map && f.modus === spielart(art)?.stufe && artVon(f) === art
    && typeof f.runde === "number" && typeof f.datum === "string" && !!f.state && typeof f.state === "object";
}

/** Alle Spielstände, der neueste zuerst. */
export function listSaves(store: Store): SaveFile[] {
  const out: SaveFile[] = [];
  for (const n of store.names()) {
    const m = KEY_RE.exec(n);
    if (!m || !spielart(m[2])) continue;
    const f = readSave(store, m[1], m[2]);
    if (f) out.push(f);
  }
  return out.sort((a, b) => b.datum.localeCompare(a.datum));
}

export function deleteSave(store: Store, map: string, art: string): void { store.remove(saveKey(map, art)); }

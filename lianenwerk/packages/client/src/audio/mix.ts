// Mischregeln (14.1, 14.4) als reine Rechnungen: Lautstärke-Kurve, Stimmen- und Raten-Grenze, Panorama,
// Intensität und Ebenen-Pegel. Ohne Web Audio, damit Tests sie direkt prüfen können.
import type { LayerId } from "./compose";

export const MAX_VOICES = 24;
export const RATE_PER_SEC = 6;
/** Platzer (Ballon-Umbau Kapitel 6): höchstens 6 eigene Stimmen je 40 ms, der Rest wird zum Knattern. */
export const POP_VOICES = 6;
export const POP_WINDOW = 0.04;
export const PAN_MAX = 0.6;
export const PITCH_JITTER = 0.04;
export const DUCK_DB = -6;
export const DUCK_SEC = 1.5;
export const FOREIGN_DB = -3;
/** Musik liegt 6 dB unter den Effekten. */
export const MUSIC_DB = -6;
export const MUSIC_LOWPASS = 9000;
export const LAYER_THRESHOLDS: Record<LayerId, number> = { bass: 0, pad: 0, rhythmus: 0.15, arpeggio: 0.35, melodie: 0.5, spezial: 0.7 };
export const MAX_LOUD_LAYERS = 5;

/** Wichtigkeit: höher gewinnt, wenn alle Stimmen belegt sind. */
export const PRIO = { leise: 0, normal: 1, wichtig: 2, ui: 3, top: 4 } as const;

/**
 * Zielpegel für den Pegelausgleich (dBFS, gemessen am Klang selbst, vor Bussen, Hall und Limiter).
 * tools/audio-levels.ts rendert jeden Klang im OfflineAudioContext und schreibt die Korrekturen nach levels.ts.
 * Häufige Klänge (Treffer, Schüsse) liegen unter seltenen, wichtigen (Boss, Durchbruch, Level-Up).
 */
export const SFX_PEAK_TARGET_DB: Record<number, number> = { [PRIO.leise]: -15, [PRIO.normal]: -10, [PRIO.wichtig]: -6, [PRIO.ui]: -12, [PRIO.top]: -3 };
export const SFX_PEAK_OVERRIDE_DB: Record<string, number> = {
  ui_hover: -24, ui_klick: -15, ui_tab: -15, ui_auf: -16, ui_zu: -16, ui_fehler: -11, ui_levelup: -4, ui_freischaltung: -8,
  laterne_knistern: -20, countdown: -9, windboe: -13, welle: -13, zone_weg: -18, tarn: -18,
  // Platzer sind sehr häufig: leise, das Knattern noch etwas darunter; das Windpfeifen ist nur ein Hauch
  platzen_1: -17, platzen_2: -17, platzen_3: -17, knattern: -19, flieger_wind: -22, abprallen: -16, koeder: -17,
};
/** Schleifen und Musik: Kurzzeit-Effektivwert (größtes 400-ms-Fenster). */
export const LOOP_RMS_TARGET_DB = -28;
export const LOOP_RMS_OVERRIDE_DB: Record<string, number> = { laterne: -32, drohnen: -31, laser: -30, sturm: -26, zeppelin: -31 };
export const SONG_RMS_TARGET_DB = -14;
export const SONG_RMS_OVERRIDE_DB: Record<string, number> = { MENU: -15 };
/** Grenzen für eine einzelne Korrektur, damit ein Messfehler nie zu extremen Pegeln führt. */
export const TRIM_LIMIT_DB = { min: -30, max: 42 };

export function sfxPeakTarget(id: string, prio: number): number {
  return SFX_PEAK_OVERRIDE_DB[id] ?? SFX_PEAK_TARGET_DB[prio] ?? -10;
}

/** Korrektur aus einer Messung: Ziel − Ist, begrenzt und auf 0,5 dB gerundet. */
export function trimFor(target: number, measured: number): number {
  if (!Number.isFinite(measured)) return 0;
  const d = Math.max(TRIM_LIMIT_DB.min, Math.min(TRIM_LIMIT_DB.max, target - measured));
  return Math.round(d * 2) / 2;
}

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

export function dbToGain(db: number): number {
  return Math.pow(10, db / 20);
}

/** Regler 0–100 → Verstärkung. Quadratisch, damit die Mitte nicht schon fast voll klingt. */
export function volumeGain(v: number): number {
  const k = clamp01((Number.isFinite(v) ? v : 0) / 100);
  return k * k;
}

/** Panorama aus der x-Position auf dem Feld (±0,6). */
export function panFor(x: number, width: number): number {
  if (!Number.isFinite(x) || width <= 0) return 0;
  return Math.max(-PAN_MAX, Math.min(PAN_MAX, ((x / width) * 2 - 1) * PAN_MAX));
}

/** Tonhöhen-Faktor ±4 % aus einer Zufallszahl in [0, 1). */
export function pitchJitter(r: number): number {
  return 1 + (r * 2 - 1) * PITCH_JITTER;
}

/**
 * Höchstens n Auslösungen je Schlüssel in einem gleitenden Fenster (14.1: 6 pro Sekunde).
 * Was darüber hinausgeht, wird gezählt und beim nächsten erlaubten Klang „zusammengefasst“ (etwas lauter).
 */
export class RateLimiter {
  private hits = new Map<string, number[]>();
  private held = new Map<string, number>();
  constructor(readonly max = RATE_PER_SEC, readonly window = 1) {}
  take(key: string, now: number): { ok: boolean; merged: number } {
    let list = this.hits.get(key);
    if (!list) { list = []; this.hits.set(key, list); }
    while (list.length && now - list[0] >= this.window) list.shift();
    if (list.length >= this.max) { this.held.set(key, (this.held.get(key) || 0) + 1); return { ok: false, merged: 0 }; }
    list.push(now);
    const merged = this.held.get(key) || 0;
    this.held.delete(key);
    return { ok: true, merged };
  }
  /** Lauter je zusammengefasstem Klang (+1 dB, höchstens +4 dB). */
  static boost(merged: number): number {
    return dbToGain(Math.min(4, merged));
  }
  clear(): void { this.hits.clear(); this.held.clear(); }
}

export interface Voice { n: number; key: string; prio: number; start: number; end: number; stop?: () => void }

/** Stimmenverwaltung: höchstens 24 gleichzeitig; ist alles voll, weicht die unwichtigste, älteste Stimme. */
export class VoicePool {
  private list: Voice[] = [];
  private seq = 0;
  constructor(readonly max = MAX_VOICES) {}
  active(now: number): Voice[] {
    this.list = this.list.filter((v) => v.end > now);
    return this.list;
  }
  admit(key: string, prio: number, now: number, dur: number): { voice: Voice | null; stolen: Voice | null } {
    const act = this.active(now);
    let stolen: Voice | null = null;
    if (act.length >= this.max) {
      let victim = act[0];
      for (const v of act) if (v.prio < victim.prio || (v.prio === victim.prio && v.start < victim.start)) victim = v;
      if (victim.prio > prio) return { voice: null, stolen: null };
      this.list.splice(this.list.indexOf(victim), 1);
      victim.stop?.();
      stolen = victim;
    }
    const voice: Voice = { n: ++this.seq, key, prio, start: now, end: now + Math.max(0.02, dur) };
    this.list.push(voice);
    return { voice, stolen };
  }
  clear(): void { for (const v of this.list) v.stop?.(); this.list = []; }
}

export interface IntensityInput { round: number; rounds: number; alive: number; phase: string; boss: boolean }

/** Intensität 0–1 aus Rundenfortschritt und lebenden Rostlingen (14.4). Boss: mindestens 0,85. */
export function intensityTarget(o: IntensityInput): number {
  const p = o.rounds > 0 ? clamp01(o.round / o.rounds) : 0;
  const a = o.phase === "kampf" ? clamp01(o.alive / (6 + o.round * 0.5)) : 0;
  let i = 0.15 + 0.4 * p + 0.45 * a;
  if (o.boss) i = Math.max(i, 0.85);
  return clamp01(i);
}

/** Weich nachführen: steigt in gut einer Sekunde, fällt langsamer (kein Pumpen). */
export function smoothIntensity(cur: number, target: number, dt: number): number {
  const tau = target > cur ? 1.2 : 4;
  return cur + (target - cur) * (1 - Math.exp(-Math.max(0, dt) / tau));
}

export type MusicMode = "bau" | "kampf" | "menu";

/** Pegel je Ebene: gestaffelt nach Schwellen, Bauphase halbiert Rhythmus und Melodie, höchstens 5 Ebenen laut. */
export function layerLevels(intensity: number, mode: MusicMode): Record<LayerId, number> {
  const out = {} as Record<LayerId, number>;
  for (const [id, th] of Object.entries(LAYER_THRESHOLDS) as [LayerId, number][]) out[id] = th === 0 ? 1 : clamp01((intensity - th) / 0.1);
  if (mode === "bau") { out.rhythmus *= 0.5; out.melodie *= 0.5; }
  const loud = Object.values(out).filter((g) => g > 0.5).length;
  if (loud > MAX_LOUD_LAYERS) out.pad = Math.min(out.pad, 0.3);
  return out;
}

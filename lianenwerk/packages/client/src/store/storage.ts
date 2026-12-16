// Lokale Ablage (16.1): alles unter dem Präfix „lianenwerk.“ im localStorage, jedes Objekt mit schemaVersion.
// Kein Konto, keine Übertragung: Daten verlassen das Gerät nur über „Exportieren“.

export const PREFIX = "lianenwerk.";

/** Minimale Schnittstelle, damit Tests eine Ablage im Speicher einsetzen können. */
export interface KV {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
  key(i: number): string | null;
  readonly length: number;
}

export class MemoryKV implements KV {
  private m = new Map<string, string>();
  constructor(private quota = Infinity) {}
  getItem(k: string): string | null { return this.m.has(k) ? this.m.get(k)! : null; }
  setItem(k: string, v: string): void {
    let size = v.length + k.length;
    for (const [kk, vv] of this.m) if (kk !== k) size += kk.length + vv.length;
    if (size > this.quota) { const e = new Error("Speicher voll"); e.name = "QuotaExceededError"; throw e; }
    this.m.set(k, v);
  }
  removeItem(k: string): void { this.m.delete(k); }
  key(i: number): string | null { return [...this.m.keys()][i] ?? null; }
  get length(): number { return this.m.size; }
}

export type SaveResult = { ok: true } | { ok: false; grund: "voll" | "gesperrt" };

/** Fehler beim Schreiben werden gemeldet (Fehlerbildschirm „Speicher voll“), nie geworfen. */
export type StorageListener = (r: SaveResult & { ok: false }) => void;

export class Store {
  private listeners: StorageListener[] = [];
  constructor(private kv: KV | null) {}

  get available(): boolean { return this.kv !== null; }
  onError(fn: StorageListener): void { this.listeners.push(fn); }

  read<T = unknown>(name: string): T | null {
    if (!this.kv) return null;
    try {
      const raw = this.kv.getItem(PREFIX + name);
      return raw === null ? null : (JSON.parse(raw) as T);
    } catch {
      return null;
    }
  }

  write(name: string, value: unknown): SaveResult {
    if (!this.kv) return this.fail({ ok: false, grund: "gesperrt" });
    try {
      this.kv.setItem(PREFIX + name, JSON.stringify(value));
      return { ok: true };
    } catch (e) {
      const full = e instanceof Error && (e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED");
      return this.fail({ ok: false, grund: full ? "voll" : "gesperrt" });
    }
  }

  remove(name: string): void { try { this.kv?.removeItem(PREFIX + name); } catch { /* nichts zu tun */ } }

  /** Alle eigenen Schlüssel (ohne Präfix). */
  names(): string[] {
    if (!this.kv) return [];
    const out: string[] = [];
    for (let i = 0; i < this.kv.length; i++) {
      const k = this.kv.key(i);
      if (k && k.startsWith(PREFIX)) out.push(k.slice(PREFIX.length));
    }
    return out.sort();
  }

  /** Alles löschen (13.5 „Daten“). */
  clearAll(): void { for (const n of this.names()) this.remove(n); }

  private fail(r: SaveResult & { ok: false }): SaveResult {
    for (const fn of this.listeners) fn(r);
    return r;
  }
}

/** Ablage des Browsers, falls erlaubt (privater Modus oder gesperrte Cookies liefern null). */
export function browserKV(): KV | null {
  try {
    const s = window.localStorage;
    const t = PREFIX + "__test";
    s.setItem(t, "1");
    s.removeItem(t);
    return s;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- Export und Import

export const EXPORT_APP = "lianenwerk";
export const EXPORT_VERSION = 1;

export interface ExportFile { app: typeof EXPORT_APP; exportVersion: number; datum: string; daten: Record<string, unknown> }

export function exportAll(store: Store, now = new Date()): ExportFile {
  const daten: Record<string, unknown> = {};
  for (const n of store.names()) { const v = store.read(n); if (v !== null) daten[n] = v; }
  return { app: EXPORT_APP, exportVersion: EXPORT_VERSION, datum: now.toISOString(), daten };
}

/** Höchste bekannte Schema-Version je Datenart; neuere werden abgelehnt (16.1). */
export type KnownVersions = (name: string) => number | null;

export type ImportResult = { ok: true; anzahl: number } | { ok: false; text: string };

/**
 * Prüft eine Export-Datei vollständig, bevor etwas geschrieben wird. Bestehende Daten werden ersetzt,
 * Schlüssel, die die Datei nicht kennt, bleiben unberührt.
 */
export function importAll(store: Store, text: string, known: KnownVersions): ImportResult {
  let f: unknown;
  try { f = JSON.parse(text); } catch { return { ok: false, text: "Die Datei ist kein gültiger Lianenwerk-Export." }; }
  const file = f as Partial<ExportFile>;
  if (!file || typeof file !== "object" || file.app !== EXPORT_APP || typeof file.daten !== "object" || file.daten === null) {
    return { ok: false, text: "Die Datei ist kein gültiger Lianenwerk-Export." };
  }
  if (typeof file.exportVersion !== "number" || file.exportVersion > EXPORT_VERSION) {
    return { ok: false, text: "Diese Datei stammt aus einer neueren Version von Lianenwerk. Bitte aktualisiere zuerst das Spiel." };
  }
  const entries = Object.entries(file.daten);
  for (const [name, v] of entries) {
    const max = known(name);
    if (max === null) return { ok: false, text: `Unbekannter Eintrag „${name}“ in der Datei.` };
    const ver = (v as { schemaVersion?: unknown })?.schemaVersion;
    if (typeof ver !== "number" || !Number.isInteger(ver) || ver < 1) return { ok: false, text: `Eintrag „${name}“ hat keine gültige Version.` };
    if (ver > max) return { ok: false, text: "Diese Datei stammt aus einer neueren Version von Lianenwerk. Bitte aktualisiere zuerst das Spiel." };
  }
  for (const [name, v] of entries) {
    const r = store.write(name, v);
    if (!r.ok) return { ok: false, text: r.grund === "voll" ? "Der Speicher ist voll. Lösche alte Daten und versuche es noch einmal." : "Der Browser erlaubt hier kein Speichern." };
  }
  return { ok: true, anzahl: entries.length };
}

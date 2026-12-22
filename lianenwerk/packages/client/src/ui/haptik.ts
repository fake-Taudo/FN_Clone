// Haptik (Teil 4, Kapitel 8): kurze Vibration auf Geräten, die es können. Abschaltbar unter Einstellungen → Steuerung.
import { settings } from "../store/app";

/** Dauer je Aktion in Millisekunden. */
export const HAPTIK = { banane: 6, setzen: 10, verkaufen: 10, sack: 12, upgrade: 15, faehigkeit: 20, stufe5: 25, treffer: 30, level: 30, phase: 40 } as const;

export function haptik(was: keyof typeof HAPTIK | number): void {
  if (!settings.value.steuerung.haptik) return;
  try { if ("vibrate" in navigator) navigator.vibrate(typeof was === "number" ? was : HAPTIK[was]); } catch { /* nicht unterstützt */ }
}

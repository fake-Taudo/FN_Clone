// Gemeinsame Ablage und Einstellungen der App (eine Instanz je Seite).
import { Store, browserKV } from "./storage";
import { SettingsStore, applyToDocument, defaultSettings, type Settings } from "./settings";
import { ProfileStore, defaultProfile } from "./profile";
import { PROGRESSION, loadUnlocks } from "@sim/data";

export function deviceDefaults(): Settings {
  const mq = (q: string) => typeof matchMedia === "function" && matchMedia(q).matches;
  return defaultSettings({ reducedMotion: mq("(prefers-reduced-motion: reduce)"), touch: mq("(pointer: coarse)") });
}

export const store = new Store(browserKV());
export const settings = new SettingsStore(store, deviceDefaults());
export const profile = new ProfileStore(store, () => defaultProfile(), PROGRESSION, loadUnlocks());

const FONT = { klein: 0.9, normal: 1, gross: 1.15 } as const;

/** Grundschrift: skaliert mit dem Fenster (13.2) und der gewählten Schriftgröße (4.7). Nie unter 14 px logisch. */
export function applyFontScale(): void {
  const W = window.innerWidth, H = window.innerHeight;
  const ui = Math.max(0.72, Math.min(1.25, Math.min(H / 720, W / 1280)));
  const px = Math.max(14, 16 * ui * FONT[settings.value.zugang.schrift]);
  document.documentElement.style.fontSize = px.toFixed(2) + "px";
}

applyToDocument(settings.value);
settings.subscribe((s) => { applyToDocument(s); applyFontScale(); });

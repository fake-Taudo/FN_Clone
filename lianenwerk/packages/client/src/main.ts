// Einstieg: Ladebildschirm → Hauptmenü → Kartenwahl → Modus-Wahl → Partie. Info und Einstellungen vom Hauptmenü aus.
import "./style.css";
import { loadContent } from "@sim/data";
import type { Content } from "@sim/content";
import type { ModeDef } from "@sim/types";
import texts from "@data/texts.json";
import { GameSession, type SessionExit } from "./game/session";
import { MapSelect } from "./screens/mapSelect";
import { ModeSelect } from "./screens/modeSelect";
import { MainMenu } from "./screens/mainMenu";
import { InfoScreen } from "./screens/info";
import { settingsView } from "./screens/settingsView";
import { Logo } from "./render/logo";
import { rankaSvg } from "./ui/ranka";
import { applyFontScale, store } from "./store/app";
import { showCrash, showStorageProblem, showUnsupported, unsupportedReason } from "./ui/errorScreen";

const app = document.getElementById("app")!;
let content: Content;
/** Der gerade sichtbare Bildschirm (genau einer). */
let screen: { dispose(): void } | null = null;
let session: GameSession | null = null;
let lastMap: string | null = null;
let lastMode: ModeDef["id"] = "mittel";

function setBoot(k: number): void {
  const fill = document.getElementById("boot-fill");
  if (fill) fill.style.width = Math.round(k * 100) + "%";
}

/** Ladetipp mit Ranka (13.1 Nr. 1). */
function bootTip(): void {
  const tips = texts.ranka.ladetipps;
  const el = document.getElementById("boot-tip");
  if (!el) return;
  const face = document.createElement("span");
  face.className = "boot-face";
  face.innerHTML = rankaSvg();
  const text = document.createElement("span");
  text.textContent = tips[Math.floor(Math.random() * tips.length)];
  el.textContent = "";
  el.append(face, text);
}

/** Ladebildschirm (13.1 Nr. 1): das Logo aus Lianen und Zahnrädern ersetzt die Schrift, sobald die Schrift geladen ist. */
function bootLogo(): void {
  const host = document.querySelector(".boot-logo") as HTMLElement | null;
  if (!host) return;
  const cv = document.createElement("canvas");
  cv.className = "boot-logo-cv";
  cv.setAttribute("aria-hidden", "true");
  host.textContent = "";
  host.append(cv, Object.assign(document.createElement("span"), { className: "sr-only", textContent: "Lianenwerk" }));
  const logo = new Logo(cv);
  const r = cv.getBoundingClientRect();
  logo.build(r.width, r.height, Math.min(window.devicePixelRatio || 1, 2));
  const t0 = performance.now();
  const tick = (now: number) => { if (!cv.isConnected) return; logo.draw((now - t0) / 1000); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}

function guardGestures(): void {
  // Kein Browser-Zoom, kein Kontextmenü, kein Doppeltipp-Zoom (13.3)
  const stop = (e: Event) => e.preventDefault();
  document.addEventListener("gesturestart", stop, { passive: false });
  document.addEventListener("dblclick", stop, { passive: false });
  document.addEventListener("contextmenu", stop);
  document.addEventListener("touchmove", (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
}

/** Karte aus der Adresse (?karte=M07, optional &modus=leicht) startet sofort. */
function fromUrl(): { map: string; mode: ModeDef["id"] } | null {
  const q = new URLSearchParams(location.search);
  const id = q.get("karte")?.toUpperCase();
  if (!id || !content.maps.some((m) => m.id === id)) return null;
  const mode = q.get("modus");
  return { map: id, mode: mode === "leicht" || mode === "schwer" ? mode : "mittel" };
}

function show(next: () => { dispose(): void }): void {
  screen?.dispose();
  screen = null;
  session = null;
  screen = next();
}

function showMenu(): void {
  show(() => new MainMenu(app, content, { play: showMapSelect, info: showInfo }));
}

function showInfo(): void {
  show(() => new InfoScreen(app, showMenu));
}

function showMapSelect(): void {
  show(() => new MapSelect(app, content, showModeSelect, showMenu, lastMap));
}

function showModeSelect(mapId: string): void {
  lastMap = mapId;
  show(() => new ModeSelect(app, content, mapId, (mode) => play(mapId, mode), showMapSelect));
}

function play(mapId: string, modeId: ModeDef["id"]): void {
  lastMap = mapId;
  lastMode = modeId;
  show(() => {
    const s = new GameSession(app, content, { mapId, modeId, seed: (Math.random() * 2 ** 31) | 0, playerName: "Du" }, onExit);
    session = s;
    return s;
  });
}

function onExit(action: SessionExit): void {
  if (action === "restart" && lastMap) play(lastMap, lastMode);
  else if (action === "maps") showMapSelect();
  else showMenu();
}

/** Daten-Einstellungen von überall öffnen (z. B. nach „Speicher voll“). In der Partie ruht das Spiel so lange. */
function openDataSettings(): void {
  session?.openPause();
  const el = settingsView(() => el.remove(), { tab: "daten", inGame: !!session });
  el.classList.add("app-modal");
  document.body.append(el);
}

async function boot(): Promise<void> {
  bootTip();
  setBoot(0.15);
  guardGestures();
  window.addEventListener("error", (e) => showCrash(String(e.error?.stack || e.message)));
  window.addEventListener("unhandledrejection", (e) => showCrash(String(e.reason?.stack || e.reason)));
  const why = unsupportedReason();
  if (why) { document.getElementById("boot")?.remove(); showUnsupported(why); return; }
  store.onError((r) => { if (!r.ok) showStorageProblem(r.grund, openDataSettings); });
  applyFontScale();
  window.addEventListener("resize", applyFontScale);
  await new Promise((r) => setTimeout(r, 30));
  content = loadContent();
  setBoot(0.55);
  try {
    await Promise.race([
      Promise.all(["400 16px Fredoka", "600 16px Fredoka", "700 16px Fredoka"].map((f) => document.fonts.load(f))),
      new Promise((r) => setTimeout(r, 2000)),
    ]);
  } catch { /* Schrift kommt später nach */ }
  bootLogo();
  setBoot(1);
  const bootEl = document.getElementById("boot");
  const direct = fromUrl();
  // Kurz das Logo zeigen, dann geht es los
  await new Promise((r) => setTimeout(r, direct ? 0 : 350));
  if (direct) play(direct.map, direct.mode);
  else showMenu();
  if (bootEl) { bootEl.classList.add("out"); setTimeout(() => bootEl.remove(), 450); }
}

boot();

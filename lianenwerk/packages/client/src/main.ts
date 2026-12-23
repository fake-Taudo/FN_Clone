// Einstieg: Ladebildschirm → Hauptmenü → Kartenwahl → Modus-Wahl → Partie.
// Vom Hauptmenü aus: Fortsetzen, Werkbuch, Profil, Einstellungen, Info. ?debug=1 zeigt das Entwicklermenü (11.6).
import "./styles/tokens.css";
// Reihenfolge zählt: erst die Bausteine, dann die Regeln der einzelnen Bildschirme (sie dürfen die Bausteine anpassen)
import "./styles/komponenten.css";
import "./style.css";
import "./styles/partie.css";
import "./styles/look.css";
import "./styles/menue.css";
import "./styles/baum.css";
import "./styles/ende.css";
import "./styles/fenster.css";
import "./styles/buch.css";
import "./styles/koop.css";
import { loadContent } from "@sim/data";
import type { Content } from "@sim/content";
import type { ModeDef } from "@sim/types";
import { TEXTS } from "@sim/texts";
import type { Unlock } from "@sim/progression";
import { GameSession, type SessionExit } from "./game/session";
import { CoopHub } from "./screens/coop";
import { normalizeCode } from "@sim/net/protocol";
import { MapSelect } from "./screens/mapSelect";
import { ModeSelect } from "./screens/modeSelect";
import { BaumScreen } from "./screens/baum";
import { HeldenScreen } from "./screens/helden";
import { MainMenu } from "./screens/mainMenu";
import { InfoScreen } from "./screens/info";
import { WerkbuchScreen } from "./screens/werkbuch";
import { ProfileScreen } from "./screens/profileScreen";
import { DebugMenu } from "./ui/debugMenu";
import { settingsView } from "./screens/settingsView";
import { Logo } from "./render/logo";
import { rankaSvg } from "./ui/ranka";
import { applyFontScale, profile, store } from "./store/app";
import { deleteSave, type SaveFile } from "./store/saves";
import { showCrash, showStorageProblem, showUnsupported, unsupportedReason } from "./ui/errorScreen";
import { installAudio } from "./audio/uiSounds";
import { installPfeiltasten } from "./ui/pfeiltasten";
import { music } from "./audio";
import { MENU_SONG } from "./audio/music";

const app = document.getElementById("app")!;
let content: Content;
/** Der gerade sichtbare Bildschirm (genau einer). */
let screen: { dispose(): void } | null = null;
let session: GameSession | null = null;
/** Koop-Verbindung, solange man im Koop ist (über mehrere Bildschirme). */
let hub: CoopHub | null = null;
let lastMap: string | null = null;
let lastMode: ModeDef["id"] = "mittel";
/** Letzte Partie war das Tutorial (für „Neu starten“). */
let lastTutorial = false;
const query = new URLSearchParams(location.search);
/** Entwicklermenü und „alles frei“ nur mit Adress-Parameter, nie in der normalen Oberfläche (11.6). */
const DEBUG = query.get("debug") === "1";
/** Tutorial (17.1): immer dieselbe Karte, derselbe Modus und dieselben Wellen. */
const TUTORIAL_MAP = "M01";
const TUTORIAL_SEED = 1709;

function setBoot(k: number): void {
  const fill = document.getElementById("boot-fill");
  if (fill) fill.style.width = Math.round(k * 100) + "%";
}

/** Ladetipp mit Ranka (13.1 Nr. 1). */
function bootTip(): void {
  const tips = TEXTS.ranka.ladetipps;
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
  guardBack();
}

/**
 * Hardware-Zurück (Android) und Zurück-Wischen verlassen das Spiel nicht versehentlich (19.2). Ein eigener
 * Verlaufseintrag fängt „Zurück“ ab; „Zurück“ wirkt dann wie Esc: Dialog schließen, eine Ebene zurück, in der
 * Partie die Pause öffnen. Im Hauptmenü bleibt der Eintrag weg, ein zweites „Zurück“ verlässt die Seite also
 * wie gewohnt. Die nächste Bedienung setzt den Eintrag wieder.
 */
function guardBack(): void {
  let armed = !!(history.state && history.state.lianenwerk);
  const arm = () => {
    if (armed) return;
    history.pushState({ lianenwerk: true }, "");
    armed = true;
  };
  arm();
  window.addEventListener("pointerdown", arm, true);
  window.addEventListener("keydown", arm, true);
  window.addEventListener("popstate", () => {
    armed = false;
    if (document.querySelector(".main-menu")) return;
    arm();
    const target = (document.activeElement as HTMLElement | null) || document.body;
    target.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true, cancelable: true }));
  });
}

/** Karte aus der Adresse (?karte=M07, optional &modus=leicht) startet sofort. */
function fromUrl(): { map: string; mode: ModeDef["id"] } | null {
  const q = new URLSearchParams(location.search);
  const id = q.get("karte")?.toUpperCase();
  if (!id || !content.maps.some((m) => m.id === id)) return null;
  const m = q.get("modus");
  const mode: ModeDef["id"] = m === "leicht" || m === "schwer" ? m : "mittel";
  // Gesperrtes bleibt gesperrt (außer mit ?unlockall=1): dann geht es zur Kartenwahl.
  if (!profile.isUnlocked("karte", id) || !profile.isUnlocked("modus", mode)) return null;
  return { map: id, mode };
}

function show(next: () => { dispose(): void }): void {
  screen?.dispose();
  screen = null;
  session = null;
  const before = new Set(app.children);
  screen = next();
  // Übergang (4.5): der neue Bildschirm blendet weich ein (bei „Bewegung reduzieren“ nur kurz)
  for (const el of [...app.children]) {
    if (before.has(el)) continue;
    el.classList.add("screen-in");
    const done = (e: Event) => { if (e.target !== el) return; el.classList.remove("screen-in"); el.removeEventListener("animationend", done); };
    el.addEventListener("animationend", done);
  }
}

function showMenu(): void {
  if (hub) { const h = hub; hub = null; h.dispose(); }
  music.play(MENU_SONG);
  show(() => new MainMenu(app, content, {
    // Erste Partie (17.1): das Tutorial auf M01 (Leicht)
    play: () => (profile.value.tutorialErledigt ? showMapSelect() : playTutorial()),
    affen: () => show(() => new BaumScreen(app, content, showMenu)),
    helden: () => showHelden(showMenu),
    coop: () => openCoop(),
    resume: (f: SaveFile) => play(f.karte, f.modus, f),
    book: () => { profile.markBuch(); show(() => new WerkbuchScreen(app, content, showMenu)); },
    profile: showProfile,
    info: showInfo,
    tutorial: playTutorial,
  }));
}

/** „Zusammen spielen“ (12.1); mit Code direkt beitreten (Einladungslink ?raum=…). */
function openCoop(code?: string): void {
  if (hub) hub.dispose();
  music.play(MENU_SONG);
  const h: CoopHub = new CoopHub({
    app, content, show,
    home: () => { if (hub === h) hub = null; showMenu(); },
    setSession: (s) => { session = s; },
    lastMap: () => lastMap,
  });
  hub = h;
  h.open(code);
}

function showHelden(zurueck: () => void, id?: string): void { show(() => new HeldenScreen(app, content, zurueck, id)); }

function showProfile(): void { show(() => new ProfileScreen(app, content, showMenu)); }

function showInfo(): void {
  show(() => new InfoScreen(app, showMenu));
}

function showMapSelect(): void {
  music.play(MENU_SONG);
  show(() => new MapSelect(app, content, showModeSelect, showMenu, lastMap, showProfile));
}

function showModeSelect(mapId: string): void {
  lastMap = mapId;
  show(() => new ModeSelect(app, content, mapId, (mode, save) => play(mapId, mode, save), showMapSelect));
}

/** Zufälliger Startwert einer Partie; im Entwicklermodus über `?startwert=7` festlegbar (wiederholbare Messungen). */
function startwert(): number {
  const n = Number(query.get("startwert") ?? NaN);
  return DEBUG && Number.isInteger(n) ? n : (Math.random() * 2 ** 31) | 0;
}

function play(mapId: string, modeId: ModeDef["id"], save: SaveFile | null = null): void {
  lastMap = mapId;
  lastMode = modeId;
  lastTutorial = false;
  // Neubeginn überschreibt den alten Stand dieser Karte und dieses Modus (16.1: höchstens einer je Karte und Modus)
  if (!save) deleteSave(store, mapId, modeId);
  show(() => {
    const s = new GameSession(app, content, { mapId, modeId, seed: startwert(), playerName: profile.value.name, save, debug: DEBUG }, onExit);
    session = s;
    return s;
  });
}

/** Tutorial-Partie (17.1): M01 Leicht, fester Seed, ohne Speichern; „Neu starten“ beginnt das Tutorial von vorn. */
function playTutorial(): void {
  lastMap = TUTORIAL_MAP;
  lastMode = "leicht";
  lastTutorial = true;
  show(() => {
    const s = new GameSession(app, content, { mapId: TUTORIAL_MAP, modeId: "leicht", seed: TUTORIAL_SEED, playerName: profile.value.name, tutorial: true }, onExit);
    session = s;
    return s;
  });
}

function onExit(action: SessionExit, ziel?: Unlock): void {
  // Neustart aus dem Tutorial: wieder das Tutorial (ein echter Spielstand auf M01 Leicht bleibt unberührt)
  if (action === "restart" && lastTutorial) playTutorial();
  else if (action === "restart" && lastMap) play(lastMap, lastMode);
  // Vom Endbildschirm aus: erst die gemerkte Freischaltung ansehen, danach zur Kartenwahl
  else if (action === "maps" && ziel?.kind === "turm") show(() => new WerkbuchScreen(app, content, showMapSelect, { kind: "turm", id: ziel.id }));
  else if (action === "maps" && ziel?.kind === "held") showHelden(showMapSelect, ziel.id);
  else if (action === "maps") { if (ziel?.kind === "karte") lastMap = ziel.id; showMapSelect(); }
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
  installAudio();
  installPfeiltasten();
  window.addEventListener("error", (e) => showCrash(String(e.error?.stack || e.message)));
  window.addEventListener("unhandledrejection", (e) => showCrash(String(e.reason?.stack || e.reason)));
  const why = unsupportedReason();
  if (why) { document.getElementById("boot")?.remove(); showUnsupported(why); return; }
  store.onError((r) => { if (!r.ok) showStorageProblem(r.grund, openDataSettings); });
  if (query.get("unlockall") === "1") profile.unlockAll = true;
  applyFontScale();
  window.addEventListener("resize", applyFontScale);
  await new Promise((r) => setTimeout(r, 30));
  content = loadContent();
  setBoot(0.55);
  // Katalogseite für die Ballon-Darstellung (Teil 2, 5.3) – nicht im Menü verlinkt
  if (query.has("ui-katalog")) {
    const { showUiKatalog } = await import("./screens/uiKatalog");
    applyFontScale();
    document.getElementById("boot")?.remove();
    const art = query.get("ui-katalog");
    if (art) (await import("./screens/endKatalog")).showEndKatalog(app, content, art);
    else showUiKatalog(app, content);
    return;
  }
  if (query.has("ballon-katalog")) {
    const { showBallonKatalog } = await import("./screens/ballonKatalog");
    document.getElementById("boot")?.remove();
    showBallonKatalog(app, content, query.get("ballon-katalog"), Number(query.get("n") || 400));
    return;
  }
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
  // Einladungslink (12.1): ?raum=K7M2QD öffnet „Raum beitreten“ mit dem Code; der Parameter verschwindet aus der Adresse
  const invite = query.get("raum") ? normalizeCode(query.get("raum") || "") : "";
  if (invite) { query.delete("raum"); history.replaceState(null, "", location.pathname + (query.toString() ? "?" + query : "") + location.hash); }
  // Kurz das Logo zeigen, dann geht es los
  await new Promise((r) => setTimeout(r, direct || invite ? 0 : 350));
  if (invite) openCoop(invite);
  else if (direct) play(direct.map, direct.mode);
  else showMenu();
  if (DEBUG) new DebugMenu(content, () => session, () => { if (!session) showMenu(); });
  if (bootEl) { bootEl.classList.add("out"); setTimeout(() => bootEl.remove(), 450); }
}

boot();

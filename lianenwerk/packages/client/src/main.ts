// Einstieg: Ladebildschirm → Startbildschirm → Hauptmenü → Kartenwahl → Modus-Wahl → Partie.
// Vom Hauptmenü aus: Fortsetzen, Affenwissen, Kräfte, Profil, Einstellungen, Info. ?debug=1 zeigt das Entwicklermenü (11.6).
import "./styles/tokens.css";
// Reihenfolge zählt: erst die Bausteine, dann die Regeln der einzelnen Bildschirme (sie dürfen die Bausteine anpassen)
import "./styles/komponenten.css";
import "./style.css";
import "./styles/partie.css";
import "./styles/look.css";
import "./styles/start.css";
import "./styles/menue.css";
import "./styles/baum.css";
import "./styles/gruppen.css";
import "./styles/karten.css";
import "./styles/ende.css";
import "./styles/fenster.css";
import "./styles/wissen.css";
import "./styles/kraefte.css";
import "./styles/koop.css";
import "./styles/sozial.css";
import "./styles/lobby.css";
import "./styles/profil.css";
import "./styles/belohnung.css";
import "./styles/wahl.css";
import { loadContent } from "@sim/data";
import type { Content } from "@sim/content";
import type { ModeDef } from "@sim/types";
import { GameSession, type SessionExit } from "./game/session";
import { CoopHub } from "./screens/coop";
import { FreundeScreen } from "./screens/freunde";
import { freunde } from "./store/freundeApp";
import { installFreundHinweis } from "./ui/freundHinweis";
import { freundCode } from "@sim/net/freunde";
import { normalizeCode } from "@sim/net/protocol";
import { StartScreen } from "./screens/start";
import { MapSelect } from "./screens/mapSelect";
import { ModeSelect, type ModusSeite } from "./screens/modeSelect";
import { calm } from "./screens/statistik";
import { AffenScreen } from "./screens/affen";
import { BaumScreen } from "./screens/baum";
import { HeldenScreen } from "./screens/helden";
import { MainMenu, knoepfeVorab } from "./screens/mainMenu";
import { PostScreen } from "./screens/post";
import { ladeschritte } from "./screens/vorspann";
import { heimVorab } from "./kunst/heim/szene";
import { ladebild } from "./kunst/muenze";
import { h } from "./ui/dom";
import { TEXTS } from "@sim/texts";
import { GeschenkboxScreen } from "./screens/geschenkbox";
import { InfoScreen } from "./screens/info";
import { WissenScreen } from "./screens/wissen";
import { KraefteScreen } from "./screens/kraefte";
import { ProfileScreen } from "./screens/profileScreen";
import { DebugMenu } from "./ui/debugMenu";
import { settingsView } from "./screens/settingsView";
import { applyFontScale, profile, settings, store } from "./store/app";
import { artVon, deleteSave, listSaves, saveKey, type SaveFile } from "./store/saves";
import { spielart } from "@sim/spielarten";
import { showCrash, showStorageProblem, showUnsupported, unsupportedReason } from "./ui/errorScreen";
import { installAudio } from "./audio/uiSounds";
import { packeAus, waehleAffen } from "./ui/affenwahl";
import { belohnungVorab } from "./ui/belohnung";
import { installPfeiltasten } from "./ui/pfeiltasten";
import { music } from "./audio";
import type { Gruppe } from "./ui/gruppen";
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
let lastArt = "mittel";
/** Letzte Partie war das Tutorial (für „Neu starten“). */
let lastTutorial = false;
const query = new URLSearchParams(location.search);
/** Entwicklermenü und „alles frei“ nur mit Adress-Parameter, nie in der normalen Oberfläche (11.6). */
const DEBUG = query.get("debug") === "1";
/** Tutorial (17.1): immer dieselbe Karte, derselbe Modus und dieselben Wellen. */
const TUTORIAL_MAP = "M01";
const TUTORIAL_SEED = 1709;
/** So lange (ms) dreht sich das goldene Ritzel nach START mindestens. */
const RITZEL_MIN = 1500;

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
 * Partie die Pause öffnen. Im Start- und Hauptmenü bleibt der Eintrag weg, ein zweites „Zurück“ verlässt die Seite also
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
    if (document.querySelector(".main-menu, .start-screen")) return;
    arm();
    const target = (document.activeElement as HTMLElement | null) || document.body;
    target.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true, cancelable: true }));
  });
}

/** Karte aus der Adresse (?karte=M07, optional &modus=leicht oder &art=militaer) startet sofort. */
function fromUrl(): { map: string; mode: ModeDef["id"]; art: string } | null {
  const q = new URLSearchParams(location.search);
  const id = q.get("karte")?.toUpperCase();
  if (!id || !content.maps.some((m) => m.id === id)) return null;
  const m = q.get("modus"), a = spielart(q.get("art") ?? (m === "leicht" || m === "schwer" ? m : "mittel"));
  // Gesperrtes bleibt gesperrt (außer mit ?unlockall=1): dann geht es zur Kartenwahl.
  if (!a || !profile.karteOffen(id) || !profile.artOffen(id, a)) return null;
  return { map: id, mode: a.stufe, art: a.id };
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
  if (hub) hub.meldeOrt(); else freunde.wo(session ? "spiel" : "menue");
  if (!session && !(screen instanceof StartScreen)) void wahlPflicht([...app.children].find((el) => !before.has(el)) as HTMLElement | undefined);
}

/** Steht noch eine Affenwahl aus (Level-Up weggeklickt, Profil umgestellt) oder ist ein Geschenk voll, kommt sie vor allem anderen dran. */
async function wahlPflicht(parent: HTMLElement | undefined): Promise<void> {
  if (!parent || (!profile.offeneWahlen.length && !profile.value.box.auspacken.length)) return;
  const jetzt = screen;
  await waehleAffen(content, parent, calm, { erklaeren: true });
  await packeAus(content, parent, calm);
  // Der Bildschirm darunter zeigt noch den Stand von vorher
  if (jetzt && screen === jetzt && jetzt instanceof MainMenu) showMenu();
}

/** Nach START: Das goldene Ritzel dreht sich auf Schwarz, darunter entsteht der Homescreen; es geht, sobald alle Bilder da sind. */
function ritzelZumMenue(): void {
  const el = h("div", { class: "laden auf", attrs: { role: "status" }, html: ladebild(TEXTS.ui.start.laedt) });
  document.body.append(el);
  setTimeout(() => {
    showMenu();
    const s = screen, da = s instanceof MainMenu ? s.bereit : null;
    void Promise.all([Promise.race([da, new Promise((r) => setTimeout(r, 5000))]), new Promise((r) => setTimeout(r, RITZEL_MIN))]).then(() => { el.classList.add("out"); setTimeout(() => el.remove(), 400); });
  }, 260);
}

function showMenu(): void {
  if (hub) { const h = hub; hub = null; h.dispose(); }
  music.play(MENU_SONG);
  show(() => new MainMenu(app, content, {
    // Erste Partie (17.1): das Tutorial auf M01 (Leicht)
    play: () => (profile.value.tutorialErledigt ? showMapSelect() : playTutorial()),
    affen: () => showAffen(),
    helden: () => showHelden(showMenu),
    bosse: () => showMapSelect(true),
    coop: () => openCoop(),
    freunde: () => showFreunde(freunde.liste.value.eingang.length ? "anfragen" : "freunde", undefined, showMenu),
    post: () => show(() => new PostScreen(app, showMenu)),
    wissen: () => showWissen(),
    geschenk: () => show(() => new GeschenkboxScreen(app, content, showMenu)),
    kraefte: () => showKraefte(showMenu),
    profile: showProfile,
    info: showInfo,
    tutorial: playTutorial,
  }));
}

/** Freunde; „Zurück“ führt zur Koop-Seite oder dorthin, wo man herkam. Mit Code (Link ?freund=…) ist „Freund hinzufügen“ schon offen. */
function showFreunde(tab: "freunde" | "anfragen" = "freunde", hinzu?: string, zurueck: () => void = () => openCoop()): void {
  if (hub) { const h = hub; hub = null; h.dispose(); }
  music.play(MENU_SONG);
  show(() => new FreundeScreen(app, content, { zurueck, beitreten: (code) => openCoop({ code }), einladen: (laden) => openCoop({ laden }) }, tab, hinzu));
}

/** „Zusammen spielen“ (12.1); mit Code direkt beitreten (Einladungslink ?raum=…), mit `laden` einen Raum für diese Person öffnen. */
function openCoop(o: { code?: string; laden?: string; seite?: "schnell" } = {}): void {
  if (hub) hub.dispose();
  music.play(MENU_SONG);
  const h: CoopHub = new CoopHub({
    app, content, show,
    home: () => { if (hub === h) hub = null; showMenu(); },
    setSession: (s) => { session = s; },
    lastMap: () => lastMap,
    held: (zurueck) => showHelden(zurueck),
    freunde: () => showFreunde(freunde.liste.value.eingang.length ? "anfragen" : "freunde"),
  });
  hub = h;
  h.open(o);
}

/** Startbildschirm: steht bei jedem Öffnen vor dem Hauptmenü; START schaltet zugleich den Ton frei. */
function showStart(): StartScreen {
  let s!: StartScreen;
  show(() => (s = new StartScreen(app, content, (kurz) => (kurz ? showMenu() : ritzelZumMenue()))));
  return s;
}

/** Affenmenü; eine Karte öffnet den Upgrade-Baum, „Zurück“ führt wieder zur Gruppe dieses Affen. */
function showAffen(gruppe?: Gruppe): void {
  show(() => new AffenScreen(app, content, showMenu, (def) => show(() => new BaumScreen(app, content, (d) => showAffen(d.kategorie), def.id)), gruppe));
}

function showHelden(zurueck: () => void, id?: string): void { show(() => new HeldenScreen(app, content, zurueck, id)); }

/** Affenwissen; `start` öffnet gleich einen Zweig. */
function showWissen(start?: string): void { show(() => new WissenScreen(app, content, showMenu, start)); }

/** Kräfte-Laden. */
function showKraefte(zurueck: () => void): void { show(() => new KraefteScreen(app, zurueck)); }

function showProfile(): void { show(() => new ProfileScreen(app, content, showMenu)); }

function showInfo(): void {
  show(() => new InfoScreen(app, showMenu));
}

/** Kartenwahl; mit `boss` führt jede Karte gleich zu ihren Boss-Kämpfen. */
function showMapSelect(boss = false): void {
  music.play(MENU_SONG);
  show(() => new MapSelect(app, content, {
    karte: (id) => showModeSelect(id, boss ? "boss" : null, boss), zurueck: showMenu, held: () => showHelden(() => showMapSelect(boss)), koop: () => openCoop(), boss,
  }, lastMap ?? listSaves(store)[0]?.karte ?? null));
}

/** `bossWeg`: über den Knopf „Bosse“ gekommen; dann führt „Zurück“ gleich wieder zur Boss-Karte. */
function showModeSelect(mapId: string, stufe: ModusSeite = null, bossWeg = false): void {
  lastMap = mapId;
  show(() => new ModeSelect(app, content, mapId, { spiel: (mode, save, art) => play(mapId, mode, art.id, save), bossWeg, zurueck: () => showMapSelect(bossWeg), held: (st) => showHelden(() => showModeSelect(mapId, st, bossWeg)) }, stufe));
}

/** Zufälliger Startwert einer Partie; im Entwicklermodus über `?startwert=7` festlegbar (wiederholbare Messungen). */
function startwert(): number {
  const n = Number(query.get("startwert") ?? NaN);
  return DEBUG && Number.isInteger(n) ? n : (Math.random() * 2 ** 31) | 0;
}

function play(mapId: string, modeId: ModeDef["id"], artId: string, save: SaveFile | null = null): void {
  lastMap = mapId;
  lastMode = modeId;
  lastArt = artId;
  lastTutorial = false;
  // Neubeginn überschreibt den alten Stand dieser Karte und Spielart (16.1: höchstens einer je Karte und Spielart)
  if (!save) deleteSave(store, mapId, artId);
  show(() => {
    const s = new GameSession(app, content, { mapId, modeId, artId, seed: startwert(), playerName: profile.value.name, save, debug: DEBUG }, onExit);
    session = s;
    return s;
  });
}

/** Tutorial-Partie (17.1): M01 Leicht, fester Seed, ohne Speichern; „Neu starten“ beginnt das Tutorial von vorn. */
function playTutorial(): void {
  lastMap = TUTORIAL_MAP;
  lastMode = lastArt = "leicht";
  lastTutorial = true;
  show(() => {
    const s = new GameSession(app, content, { mapId: TUTORIAL_MAP, modeId: "leicht", seed: TUTORIAL_SEED, playerName: profile.value.name, tutorial: true }, onExit);
    session = s;
    return s;
  });
}

function onExit(action: SessionExit): void {
  // Neustart aus dem Tutorial: wieder das Tutorial (ein echter Spielstand auf M01 Leicht bleibt unberührt)
  if (action === "restart" && lastTutorial) playTutorial();
  else if (action === "restart" && lastMap) play(lastMap, lastMode, lastArt);
  else if (action === "wiederholen" && session?.letzter) {
    const f = session.letzter;
    store.write(saveKey(f.karte, artVon(f)), f);
    play(f.karte, f.modus, artVon(f), f);
  }
  // Vom Endbildschirm aus: erst den gemerkten Turm ansehen, danach zur Kartenwahl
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
  guardGestures();
  installAudio();
  installPfeiltasten();
  window.addEventListener("error", (e) => showCrash(String(e.error?.stack || e.message)));
  window.addEventListener("unhandledrejection", (e) => showCrash(String(e.reason?.stack || e.reason)));
  const why = unsupportedReason();
  if (why) { document.getElementById("namen")?.remove(); document.getElementById("boot")?.remove(); showUnsupported(why); return; }
  store.onError((r) => { if (!r.ok) showStorageProblem(r.grund, openDataSettings); });
  if (query.get("unlockall") === "1") profile.unlockAll = true;
  applyFontScale();
  window.addEventListener("resize", applyFontScale);
  await new Promise((r) => setTimeout(r, 30));
  content = loadContent();
  // Katalogseite für die Ballon-Darstellung (Teil 2, 5.3) – nicht im Menü verlinkt
  if (query.has("ui-katalog") || query.has("ballon-katalog")) document.getElementById("namen")?.remove();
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
      Promise.all(["400 16px Fredoka", "600 16px Fredoka", "700 16px Fredoka", '400 16px "Lilita One"'].map((f) => document.fonts.load(f))),
      new Promise((r) => setTimeout(r, 2000)),
    ]);
  } catch { /* Schrift kommt später nach */ }
  const bootEl = document.getElementById("boot");
  const direct = fromUrl();
  if (direct) document.getElementById("namen")?.remove();
  // Einladungslink (12.1): ?raum=K7M2QD öffnet „Raum beitreten“ mit dem Code; der Parameter verschwindet aus der Adresse
  const invite = query.get("raum") ? normalizeCode(query.get("raum") || "") : "";
  if (invite) { query.delete("raum"); history.replaceState(null, "", location.pathname + (query.toString() ? "?" + query : "") + location.hash); }
  // Freundschaftslink: ?freund=ABCDEFGH23 öffnet „Freund hinzufügen“ mit dem Code
  const freund = !invite && query.get("freund") ? freundCode(query.get("freund")!) : "";
  if (freund) { query.delete("freund"); history.replaceState(null, "", location.pathname + (query.toString() ? "?" + query : "") + location.hash); }
  installFreundHinweis(content, { imSpiel: () => !!session, beitreten: (code) => openCoop({ code }), ansehen: () => showFreunde("anfragen") });
  // Vorspann: Der Doppeldecker zählt echte Ladeschritte (Startbild, Dorf, Knöpfe und Truhe zeichnen), der Startbildschirm entsteht darunter.
  // Er läuft bei jedem Öffnen ganz durch, auch über Einladungslinks; dort geht es danach ohne Titelbild weiter
  if (!direct && bootEl) {
    const s = invite || freund ? null : showStart(), still = settings.value.grafik.bewegungReduzieren;
    const titel = s ? [0, 1, 2].map((i) => () => s.vorab(i, 3)) : [], dorf = Array.from({ length: 4 }, (_, i) => () => heimVorab(i, 4)), knoepfe = [0, 1].map((i) => () => knoepfeVorab(i, 2)), truhe = () => belohnungVorab();
    // Erst laufen die Namen ganz durch (index.html); das Startbild entsteht schon darunter
    await (window as { lwNamen?: Promise<void> }).lwNamen;
    // „Bewegung reduzieren“: Die Schritte laufen genauso durch, nur Abflug und Sturzflug fehlen
    await ladeschritte(bootEl, [...titel, ...dorf, ...knoepfe, truhe], () => !!s?.weg);
    if (!s?.weg) {
      if (!still) { bootEl.classList.add("ab"); await new Promise((r) => setTimeout(r, 640)); }
      if (s) { bootEl.remove(); void s.auftritt(still); }
    }
  }
  if (invite) openCoop({ code: invite });
  else if (freund) showFreunde("freunde", freund);
  else if (direct) play(direct.map, direct.mode, direct.art);
  if (DEBUG) new DebugMenu(content, () => session, () => { if (!session) showMenu(); });
  if (bootEl?.isConnected) { bootEl.classList.add("out"); setTimeout(() => bootEl.remove(), 400); }
}

boot();

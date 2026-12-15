// Einstieg: Ladebildschirm → Partie. (Hauptmenü, Kartenwahl und weitere Bildschirme folgen in Phase 5.)
import "./style.css";
import { loadContent } from "@sim/data";
import type { Content } from "@sim/content";
import texts from "@data/texts.json";
import { GameSession } from "./game/session";
import { h } from "./ui/dom";

const app = document.getElementById("app")!;
let content: Content;
let session: GameSession | null = null;

function setBoot(k: number): void {
  const fill = document.getElementById("boot-fill");
  if (fill) fill.style.width = Math.round(k * 100) + "%";
}

function bootTip(): void {
  const tips = texts.ranka.ladetipps;
  const el = document.getElementById("boot-tip");
  if (el) el.textContent = tips[Math.floor(Math.random() * tips.length)];
}

function guardGestures(): void {
  // Kein Browser-Zoom, kein Kontextmenü, kein Doppeltipp-Zoom (13.3)
  const stop = (e: Event) => e.preventDefault();
  document.addEventListener("gesturestart", stop, { passive: false });
  document.addEventListener("dblclick", stop, { passive: false });
  document.addEventListener("contextmenu", stop);
  document.addEventListener("touchmove", (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
}

function showError(msg: string): void {
  console.error(msg);
  if (document.querySelector(".fatal")) return;
  const card = h("div", { class: "fatal" }, h("div", { class: "card" },
    h("h2", { text: "Ups, da klemmt eine Liane." }),
    h("p", { text: "Etwas ist schiefgelaufen. Lade die Seite neu, dann geht es weiter." }),
    h("button", { class: "btn big-btn primary", text: "Neu laden", attrs: { type: "button" }, on: { click: () => location.reload() } }),
  ));
  document.body.append(card);
}

function start(): void {
  session?.dispose();
  session = new GameSession(app, content, { mapId: "M01", modeId: "mittel", seed: (Math.random() * 2 ** 31) | 0, playerName: "Du" }, () => start());
}

async function boot(): Promise<void> {
  bootTip();
  setBoot(0.15);
  guardGestures();
  window.addEventListener("error", (e) => showError(String(e.error?.stack || e.message)));
  window.addEventListener("unhandledrejection", (e) => showError(String(e.reason?.stack || e.reason)));
  await new Promise((r) => setTimeout(r, 30));
  content = loadContent();
  setBoot(0.55);
  try {
    await Promise.race([
      Promise.all(["400 16px Fredoka", "600 16px Fredoka", "700 16px Fredoka"].map((f) => document.fonts.load(f))),
      new Promise((r) => setTimeout(r, 2000)),
    ]);
  } catch { /* Schrift kommt später nach */ }
  setBoot(1);
  const bootEl = document.getElementById("boot");
  start();
  if (bootEl) { bootEl.classList.add("out"); setTimeout(() => bootEl.remove(), 450); }
}

boot();

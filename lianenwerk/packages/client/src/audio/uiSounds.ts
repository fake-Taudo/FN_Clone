// Ton in der ganzen App: Entsperren bei der ersten Geste, Hinweis auf den iOS-Stummschalter (einmalig),
// Hintergrund-Pause, Lautstärken aus den Einstellungen und Klänge für Knöpfe, Tabs und Dialoge.
import { audio } from "./index";
import { settings, store } from "../store/app";

const HINT_KEY = "hinweise";

/** Welcher Oberflächen-Klang zu einem Element gehört (null = keiner, z. B. weil das Spiel selbst klingt). */
export function uiSoundFor(el: Element): string | null {
  const own = el.getAttribute("data-sfx");
  if (own) return own === "none" ? null : own;
  const cls = el.classList;
  if (el.getAttribute("role") === "tab" || cls.contains("st-tab") || cls.contains("lb-segb")) return "ui_tab";
  // Kaufen, Verkaufen und Upgraden klingen über das Spielereignis (oder den Fehler)
  if (cls.contains("tp-up") || cls.contains("bb-item") || cls.contains("bb-locked")) return null;
  // Gesperrte Karte oder gesperrter Modus: dumpfes „Tock“
  if (cls.contains("locked") && (cls.contains("ms-card") || cls.contains("mode-card") || cls.contains("md-stufe"))) return "ui_gesperrt";
  if (cls.contains("primary") || cls.contains("go-btn") || cls.contains("pf-ok") || cls.contains("sd-ok")) return "ui_bestaetigen";
  const label = (el.getAttribute("aria-label") || "").toLowerCase();
  if (cls.contains("mode-back") || cls.contains("ms-back") || cls.contains("st-close") || cls.contains("tp-close") || cls.contains("pf-cancel")
    || label.startsWith("zurück") || label.startsWith("schließen")) return "ui_abbrechen";
  if (el.matches("input[type=range]")) return null;
  return "ui_klick";
}

function isIOS(): boolean {
  const ua = navigator.userAgent || "";
  return /iP(hone|ad|od)/.test(ua) || (navigator.platform === "MacIntel" && (navigator.maxTouchPoints || 0) > 1);
}

/** Einmaliger, freundlicher Hinweis (14.1): Auf iPhone und iPad schaltet der Stummschalter den Ton ab. */
function iosHint(): void {
  if (!isIOS()) return;
  const seen = store.read<Record<string, boolean>>(HINT_KEY) || {};
  if (seen.stummschalter) return;
  store.write(HINT_KEY, { ...seen, stummschalter: true });
  const el = document.createElement("div");
  el.className = "audio-hint";
  el.setAttribute("role", "status");
  el.textContent = "Kein Ton? Dann ist vielleicht der Stummschalter an der Seite deines Geräts an.";
  document.body.append(el);
  requestAnimationFrame(() => el.classList.add("show"));
  setTimeout(() => { el.classList.remove("show"); setTimeout(() => el.remove(), 400); }, 6000);
}

let installed = false;

export function installAudio(): void {
  if (installed) return;
  installed = true;
  audio.setVolumes(settings.value.ton);
  settings.subscribe((s) => audio.setVolumes(s.ton));
  let hinted = false;
  const unlock = () => {
    audio.unlock();
    if (!hinted && audio.ready) { hinted = true; iosHint(); }
  };
  for (const ev of ["pointerdown", "keydown", "touchend"]) document.addEventListener(ev, unlock, { capture: true, passive: true });
  document.addEventListener("visibilitychange", () => audio.visibility(document.hidden));
  // Klick-Klänge: im Capture-Durchlauf, weil Knöpfe die Weitergabe stoppen
  document.addEventListener("click", (e) => {
    const el = (e.target as Element | null)?.closest?.("button, [role=button], [role=tab], a[href], input[type=checkbox], select");
    if (!el || (el as HTMLButtonElement).disabled) return;
    const id = uiSoundFor(el);
    if (id) audio.play(id);
  }, { capture: true });
  // Hover nur mit der Maus, und nur beim Wechsel auf einen anderen Knopf
  let hovered: Element | null = null;
  document.addEventListener("pointerover", (e) => {
    if (e.pointerType !== "mouse") return;
    const el = (e.target as Element | null)?.closest?.("button, [role=tab]") ?? null;
    if (el === hovered) return;
    hovered = el;
    if (el && !(el as HTMLButtonElement).disabled && uiSoundFor(el)) audio.play("ui_hover");
  }, { capture: true, passive: true });
  // Dialoge öffnen und schließen
  const SEL = ".modal, .app-modal, .lu-buehne, .cb-pop, [role=dialog]";
  const isDialog = (n: Node): boolean => n instanceof HTMLElement && !n.classList.contains("results") && !n.classList.contains("dbg-panel")
    && (n.matches(SEL) || !!n.firstElementChild?.matches(SEL));
  new MutationObserver((list) => {
    let open = false, close = false;
    for (const m of list) {
      for (const n of m.addedNodes) if (isDialog(n)) open = true;
      for (const n of m.removedNodes) if (isDialog(n)) close = true;
    }
    if (open) audio.play("ui_auf"); else if (close) audio.play("ui_zu");
  }).observe(document.body, { childList: true, subtree: true });
}

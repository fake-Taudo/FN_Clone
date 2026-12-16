// Fehlerbildschirme mit Ranka (13.1 Nr. 14): Browser nicht unterstützt, Speicher voll, unerwarteter Fehler.
// Der Verbindungsfehler für das Zusammenspielen kommt mit dem Koop-Modus (Phase 7) dazu.
import { button, h } from "./dom";
import { icon } from "./icons";
import { rankaSvg } from "./ranka";

interface Btn { label: string; icon?: string; cls?: string; on: () => void }

/** Vollbild-Karte mit Ranka, Titel, Text und Knöpfen. Gibt die Hülle zurück (zum Entfernen). */
export function errorScreen(title: string, text: string, buttons: Btn[], cls = ""): HTMLElement {
  const row = h("div", { class: "card-btns" });
  for (const b of buttons) row.append(button("big-btn " + (b.cls || ""), (b.icon ? icon(b.icon) : "") + `<span>${b.label}</span>`, b.on));
  const wrap = h("div", { class: "fatal " + cls, attrs: { role: "alertdialog", "aria-modal": "true", "aria-label": title } },
    h("div", { class: "card err-card pop" },
      h("div", { class: "err-face", html: rankaSvg() }),
      h("h2", { text: title }),
      h("p", { text }),
      row,
    ),
  );
  wrap.addEventListener("pointerdown", (e) => e.stopPropagation());
  document.body.append(wrap);
  setTimeout(() => (row.querySelector("button") as HTMLButtonElement | null)?.focus(), 0);
  return wrap;
}

/** Fehlt dem Browser etwas, das Lianenwerk braucht? Gibt den Grund zurück, sonst null. */
export function unsupportedReason(): string | null {
  if (typeof Worker === "undefined") return "Dein Browser kann keine Web Worker starten. Die Spiel-Simulation läuft aber in einem Worker.";
  let ctx: unknown = null;
  try { ctx = document.createElement("canvas").getContext("2d"); } catch { ctx = null; }
  if (!ctx) return "Dein Browser kann nicht auf eine Leinwand (Canvas) zeichnen.";
  if (typeof ResizeObserver === "undefined") return "Dein Browser ist zu alt für die Größenanpassung der Oberfläche.";
  if (typeof requestAnimationFrame === "undefined") return "Dein Browser unterstützt keine flüssigen Animationen.";
  return null;
}

export function showUnsupported(reason: string): void {
  errorScreen("Dieser Browser kann Lianenwerk nicht starten",
    `${reason} Nimm bitte einen aktuellen Browser wie Firefox, Chrome, Edge oder Safari ab Version 16.`,
    [{ label: "Nochmal versuchen", icon: "neustart", cls: "primary", on: () => location.reload() }]);
}

let crashShown = false;

/** Unerwarteter Fehler: freundlich erklären, neu laden anbieten. */
export function showCrash(detail: string): void {
  console.error(detail);
  if (crashShown) return;
  crashShown = true;
  errorScreen("Ups, da klemmt eine Liane.",
    "Etwas ist schiefgelaufen. Lade die Seite neu, dann geht es weiter. Deine gespeicherten Daten bleiben erhalten.",
    [{ label: "Neu laden", icon: "neustart", cls: "primary", on: () => location.reload() }]);
}

let fullShown = false;

/**
 * Speichern ist gescheitert (Speicher voll oder gesperrt). Einmal pro Sitzung ein Hinweis;
 * `openData` öffnet die Daten-Einstellungen zum Exportieren oder Aufräumen.
 */
export function showStorageProblem(grund: "voll" | "gesperrt", openData: () => void): void {
  if (fullShown) return;
  fullShown = true;
  const text = grund === "voll"
    ? "Der Speicher deines Browsers ist voll, deshalb konnte Lianenwerk gerade nichts sichern. Exportiere deine Daten als Datei oder gib im Browser Speicher frei. Spielen kannst du trotzdem."
    : "Dein Browser erlaubt Lianenwerk gerade nicht zu speichern (zum Beispiel im privaten Modus). Spielen kannst du trotzdem, Änderungen gelten aber nur bis zum Schließen.";
  const el = errorScreen(grund === "voll" ? "Speicher voll" : "Speichern nicht möglich", text, [
    { label: "Weiterspielen", icon: "weiter", cls: "primary", on: () => el.remove() },
    ...(grund === "voll" ? [{ label: "Zu den Daten", icon: "download", on: () => { el.remove(); openData(); } }] : []),
  ], "err-soft");
}

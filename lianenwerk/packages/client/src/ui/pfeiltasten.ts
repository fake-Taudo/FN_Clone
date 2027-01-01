// Pfeiltasten in Menüs und Fenstern (Teil 4, Kapitel 9): Der Fokus springt zur nächsten Taste in der gedrückten Richtung.
// In der laufenden Partie ohne offenes Fenster bleibt alles beim Alten (Kürzel nach Master-Prompt Anhang B).

export interface Kasten { left: number; top: number; right: number; bottom: number }
export type Richtung = "links" | "rechts" | "hoch" | "runter";

const TASTE: Record<string, Richtung> = { ArrowLeft: "links", ArrowRight: "rechts", ArrowUp: "hoch", ArrowDown: "runter" };
const ZIELE = "button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [role=button][tabindex], [tabindex='0']";
/** Oberste Ebene zuerst: Fenster, dann Bildschirme, dann das Hauptmenü. */
const EBENEN = [".modal, .app-modal, .lu-buehne, [aria-modal=true]", ".screen, .karten-screen, .results, .wissen-screen, .laden-screen, .post-screen, .profil-screen", ".main-menu"];

/** Nächstes Ziel in einer Richtung: Abstand zählt einfach, seitlicher Versatz dreifach. -1 = keins. */
export function naechstes(von: Kasten, ziele: readonly Kasten[], r: Richtung): number {
  const quer = r === "links" || r === "rechts", vor = r === "rechts" || r === "runter" ? 1 : -1;
  const mx = (von.left + von.right) / 2, my = (von.top + von.bottom) / 2;
  let best = -1, wert = Infinity;
  ziele.forEach((z, i) => {
    const zx = (z.left + z.right) / 2, zy = (z.top + z.bottom) / 2;
    const weg = (quer ? zx - mx : zy - my) * vor;
    if (weg < 4) return;
    // Überlappen sich beide in der Querrichtung, liegen sie in derselben Zeile oder Spalte: kein Versatz
    const [a0, a1, b0, b1] = quer ? [von.top, von.bottom, z.top, z.bottom] : [von.left, von.right, z.left, z.right];
    const luecke = Math.max(0, Math.max(a0, b0) - Math.min(a1, b1));
    const w = weg + luecke * 3 + Math.abs(quer ? zy - my : zx - mx) * 0.2;
    if (w < wert) { wert = w; best = i; }
  });
  return best;
}

const sichtbar = (e: HTMLElement) => e.offsetParent !== null || getComputedStyle(e).position === "fixed";

function ebene(): HTMLElement | null {
  for (const sel of EBENEN) {
    const l = [...document.querySelectorAll<HTMLElement>(sel)].filter((e) => sichtbar(e) && e.querySelector(ZIELE));
    if (l.length) return l[l.length - 1];
  }
  return null;
}

/** Nächster senkrecht rollender Behälter um ein Element, falls es einen gibt. */
function rollraum(e: HTMLElement, raum: HTMLElement): HTMLElement | null {
  for (let p = e.parentElement; p && p !== raum; p = p.parentElement) if (p.scrollHeight > p.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(p).overflowY)) return p;
  return null;
}

/** Eigene Bedeutung der Pfeile: Regler und Textfelder behalten links und rechts, Auswahllisten und rollbare Textflächen alle vier. */
function behaelt(e: Element | null, r: Richtung): boolean {
  if (!e || e === document.body) return false;
  if (e instanceof HTMLInputElement) {
    if (["checkbox", "radio", "button"].includes(e.type) || r === "hoch" || r === "runter") return false;
    // Textfeld: erst am Anfang oder Ende des Texts verlässt der Pfeil das Feld
    if (e.selectionStart === null) return true;
    return r === "links" ? e.selectionStart > 0 || e.selectionEnd! > 0 : e.selectionEnd! < e.value.length;
  }
  return e.matches("select, textarea, [contenteditable=true], [role=slider]") || (!e.matches("button, a[href], [role=button], input") && (e as HTMLElement).tabIndex >= 0);
}

/** Tab bleibt im obersten Fenster (Fokusfalle für alle Fenster, auch Pause und Einstellungen). */
function tabFalle(e: KeyboardEvent): void {
  if (e.key !== "Tab" || e.defaultPrevented) return;
  const l = [...document.querySelectorAll<HTMLElement>(EBENEN[0])].filter((x) => sichtbar(x) && x.querySelector(ZIELE));
  const raum = l[l.length - 1];
  if (!raum) return;
  const alle = [...raum.querySelectorAll<HTMLElement>(ZIELE)].filter((x) => x.tabIndex >= 0 && sichtbar(x));
  const i = alle.indexOf(document.activeElement as HTMLElement);
  if (i < 0 || (e.shiftKey ? i === 0 : i === alle.length - 1)) { e.preventDefault(); alle[e.shiftKey ? alle.length - 1 : 0]?.focus(); }
}

export function installPfeiltasten(): void {
  document.addEventListener("keydown", tabFalle);
  document.addEventListener("keydown", (e) => {
    const r = TASTE[e.key];
    if (!r || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || behaelt(document.activeElement, r)) return;
    const raum = ebene();
    if (!raum) return;
    const alle = [...raum.querySelectorAll<HTMLElement>(ZIELE)].filter((x) => x.tabIndex >= 0 && sichtbar(x));
    if (!alle.length) return;
    const jetzt = document.activeElement as HTMLElement | null;
    let ziel: HTMLElement | undefined;
    if (!jetzt || !raum.contains(jetzt)) ziel = alle.find((x) => x.classList.contains("primary")) ?? alle[0];
    else {
      const rest = alle.filter((x) => x !== jetzt);
      const suche = (l: HTMLElement[]) => l[naechstes(jetzt.getBoundingClientRect(), l.map((x) => x.getBoundingClientRect()), r)];
      // In einer rollbaren Liste geht es erst bis zu ihrem Ende, dann hinaus: Tasten daneben liegen sonst „näher“ als die verdeckten Zeilen
      const liste = r === "hoch" || r === "runter" ? rollraum(jetzt, raum) : null;
      ziel = (liste && suche(rest.filter((x) => liste.contains(x)))) || suche(rest);
    }
    if (!ziel) return;
    e.preventDefault();
    ziel.focus({ preventScroll: true });
    ziel.scrollIntoView({ block: "nearest", inline: "nearest" });
  });
}

// Aufklappliste im Holzstil: Feld mit Pfeil, darunter die Einträge, der gewählte leuchtet grün. Bedienbar mit Finger, Maus und Tastatur.
import { button, h } from "./dom";

export interface Eintrag { id: string; name: string; /** Gesperrt, mit Grund („erst Nur Primär gewinnen“). */ zu?: string }

let offen: (() => void) | null = null;
/** Schließt eine offene Liste (z. B. wenn der Bildschirm neu gezeichnet wird). */
export const listeZu = (): void => offen?.();

/**
 * Feld mit Aufklappliste. `ziel` ist der Bildschirm, über dem die Liste liegt.
 * Ohne `waehlt` ist es nur eine Anzeige (Gäste, feste Regeln).
 */
export function auswahl(o: { label: string; cls?: string; wert: string; eintraege: Eintrag[]; ziel: () => HTMLElement; waehlt?: (id: string) => void; gesperrt?: (e: Eintrag) => void }): HTMLElement {
  const name = o.eintraege.find((e) => e.id === o.wert)?.name ?? "";
  if (!o.waehlt) return h("span", { class: `aw-feld fest ${o.cls ?? ""}`, attrs: { role: "group", "aria-label": `${o.label}: ${name}` } }, h("b", { text: name }));
  const b = button(`aw-feld ${o.cls ?? ""}`, `<b></b><i class="aw-pfeil"></i>`, () => (b.getAttribute("aria-expanded") === "true" ? listeZu() : auf()), `${o.label}: ${name}`);
  b.querySelector("b")!.textContent = name;
  b.setAttribute("aria-haspopup", "listbox");
  b.setAttribute("aria-expanded", "false");
  const auf = (): void => {
    listeZu();
    const zeilen = o.eintraege.map((e) => {
      const z = button("aw-zeile" + (e.id === o.wert ? " an" : "") + (e.zu ? " zu" : ""), "", () => { if (e.zu) { o.gesperrt?.(e); return; } zu(); if (e.id !== o.wert) o.waehlt!(e.id); });
      z.append(h("b", { text: e.name }), ...(e.zu ? [h("small", { text: e.zu })] : []));
      z.setAttribute("role", "option");
      z.setAttribute("aria-selected", String(e.id === o.wert));
      if (e.zu) z.setAttribute("aria-disabled", "true");
      return z;
    });
    const l = h("div", { class: "aw-liste", attrs: { role: "listbox", "aria-label": o.label } }, ...zeilen), ziel = o.ziel();
    const zu = (): void => { if (offen !== zu) return; offen = null; l.remove(); if (b.isConnected) { b.setAttribute("aria-expanded", "false"); if (ziel.contains(document.activeElement) || document.activeElement === document.body) b.focus({ preventScroll: true }); } window.removeEventListener("keydown", taste, true); document.removeEventListener("pointerdown", aussen, true); window.removeEventListener("resize", zu); };
    const taste = (e: KeyboardEvent): void => {
      const frei = zeilen.filter((z) => z.getAttribute("aria-disabled") !== "true"), i = frei.indexOf(document.activeElement as HTMLButtonElement);
      if (e.key === "Escape" || e.key === "Tab") { if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); } zu(); return; }
      const z = e.key === "ArrowDown" ? i + 1 : e.key === "ArrowUp" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? frei.length - 1 : NaN;
      if (Number.isNaN(z)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      frei[(z + frei.length) % frei.length]?.focus();
    };
    const aussen = (e: PointerEvent): void => { if (!l.contains(e.target as Node) && !b.contains(e.target as Node)) zu(); };
    offen = zu;
    ziel.append(l);
    b.setAttribute("aria-expanded", "true");
    // Unter das Feld, wenn dort genug Platz ist, sonst dorthin, wo mehr ist
    const r = b.getBoundingClientRect(), z = ziel.getBoundingClientRect(), hoch = l.scrollHeight + 6, unten = z.bottom - r.bottom - 8, oben = r.top - z.top - 8, runter = unten >= Math.min(hoch, 240) || unten >= oben;
    l.style.left = `${r.left - z.left}px`;
    l.style.width = `${r.width}px`;
    l.style.maxHeight = `${Math.min(hoch, runter ? unten : oben)}px`;
    if (runter) l.style.top = `${r.bottom - z.top - 3}px`; else l.style.bottom = `${z.bottom - r.top - 3}px`;
    l.classList.toggle("hoch", !runter);
    const an = zeilen.find((x) => x.classList.contains("an"));
    an?.scrollIntoView({ block: "nearest" });
    an?.focus({ preventScroll: true });
    window.addEventListener("keydown", taste, true);
    document.addEventListener("pointerdown", aussen, true);
    window.addEventListener("resize", zu);
  };
  return b;
}

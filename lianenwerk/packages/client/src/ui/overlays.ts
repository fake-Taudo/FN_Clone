// Banner, Hinweise, Menüs über dem Spielfeld.
import { button, h } from "./dom";
import { icon } from "./icons";
import { rankaSvg } from "./ranka";

export class Overlays {
  readonly el: HTMLElement;
  private toastEl: HTMLElement;
  private toastTimer = 0;
  private bannerEl: HTMLElement;
  private vignette: HTMLElement;
  private modal: HTMLElement | null = null;
  private onEsc: (() => void) | null = null;
  reduceMotion = false;

  constructor() {
    this.toastEl = h("div", { class: "toast", attrs: { role: "status", "aria-live": "polite" } });
    this.bannerEl = h("div", { class: "banner-wrap", attrs: { "aria-live": "polite" } });
    this.vignette = h("div", { class: "vignette" });
    this.el = h("div", { class: "overlays" }, this.vignette, this.bannerEl, this.toastEl);
  }

  toast(text: string, ms = 2600): void {
    this.toastEl.textContent = text;
    this.toastEl.classList.remove("show");
    void this.toastEl.offsetWidth;
    this.toastEl.classList.add("show");
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toastEl.classList.remove("show"), ms);
  }

  /** Großes Banner (Rundenstart, Boss …), rutscht ein und aus. */
  banner(title: string, sub = "", kind = ""): void {
    // Kleine Banner (Fähigkeiten) ersetzen einander, statt übereinander zu liegen.
    if (kind.includes("small")) for (const old of [...this.bannerEl.querySelectorAll(".banner.small")]) old.remove();
    const b = h("div", { class: "banner " + kind + (this.reduceMotion ? " calm" : "") }, h("b", { text: title }), sub ? h("span", { text: sub }) : null);
    this.bannerEl.append(b);
    setTimeout(() => b.remove(), 1900);
  }

  /** Ladebildschirm einer Karte (10.1): Name, Ranka-Satz, Fortschrittsbalken; blendet nach `ms` aus. */
  mapLoading(name: string, ranka: string, ms: number, done: () => void): void {
    const fill = h("i");
    const el = h("div", { class: "map-load", attrs: { role: "status", "aria-live": "polite" } },
      h("div", { class: "ml-name", text: name }),
      h("div", { class: "ml-ranka" }, h("div", { class: "ml-face", html: rankaSvg() }), h("p", { text: ranka })),
      h("div", { class: "boot-bar" }, fill),
    );
    this.el.append(el);
    requestAnimationFrame(() => { fill.style.transition = `width ${ms / 1000}s ease-out`; fill.style.width = "100%"; });
    setTimeout(() => { el.classList.add("out"); done(); setTimeout(() => el.remove(), 400); }, ms);
  }

  hurt(): void {
    this.vignette.classList.remove("on");
    void this.vignette.offsetWidth;
    this.vignette.classList.add("on");
  }

  get modalOpen(): boolean { return !!this.modal; }

  closeModal(): void { this.modal?.remove(); this.modal = null; this.onEsc = null; }

  /** ESC/P bei offenem Fenster: eigene Rückkehr des Fensters, sonst `fallback`. */
  escape(fallback: () => void): void { (this.onEsc || fallback)(); }

  /** Fertiges Fenster (z. B. Einstellungen) als einziges offenes Fenster zeigen. */
  custom(el: HTMLElement, onEsc: () => void): void {
    this.closeModal();
    this.modal = el;
    this.onEsc = onEsc;
    this.el.append(el);
  }

  /** Kleines Menü mit Titel, Text (oder eigenem Inhalt) und Knöpfen. `onEsc`: was ESC tut (sonst das Standardverhalten der Partie). */
  menu(title: string, text: string | HTMLElement, buttons: { label: string; icon?: string; cls?: string; on: () => void }[], cls = "", onEsc: (() => void) | null = null): HTMLElement {
    this.closeModal();
    this.onEsc = onEsc;
    const card = h("div", { class: "card pop " + cls, attrs: { role: "dialog", "aria-modal": "true", "aria-label": title } },
      h("h2", { text: title }),
      typeof text === "string" ? (text ? h("p", { text }) : null) : text,
    );
    const row = h("div", { class: "card-btns" });
    for (const b of buttons) row.append(button("big-btn " + (b.cls || ""), (b.icon ? icon(b.icon) : "") + `<span>${b.label}</span>`, b.on));
    card.append(row);
    const m = h("div", { class: "modal" }, card);
    m.addEventListener("pointerdown", (e) => e.stopPropagation());
    this.modal = m;
    this.el.append(m);
    (row.querySelector("button") as HTMLButtonElement | null)?.focus();
    return card;
  }
}

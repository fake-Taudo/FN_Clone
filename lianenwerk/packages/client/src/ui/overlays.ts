// Banner, Hinweise, Menüs über dem Spielfeld.
import { button, h } from "./dom";
import { icon } from "./icons";

export class Overlays {
  readonly el: HTMLElement;
  private toastEl: HTMLElement;
  private toastTimer = 0;
  private bannerEl: HTMLElement;
  private vignette: HTMLElement;
  private modal: HTMLElement | null = null;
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

  hurt(): void {
    this.vignette.classList.remove("on");
    void this.vignette.offsetWidth;
    this.vignette.classList.add("on");
  }

  get modalOpen(): boolean { return !!this.modal; }

  closeModal(): void { this.modal?.remove(); this.modal = null; }

  /** Kleines Menü mit Titel, Text und Knöpfen. */
  menu(title: string, text: string, buttons: { label: string; icon?: string; cls?: string; on: () => void }[], cls = ""): HTMLElement {
    this.closeModal();
    const card = h("div", { class: "card pop " + cls, attrs: { role: "dialog", "aria-modal": "true", "aria-label": title } },
      h("h2", { text: title }),
      text ? h("p", { text }) : null,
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

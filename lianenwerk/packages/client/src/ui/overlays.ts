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
  private intro: HTMLElement | null = null;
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

  /**
   * Boss-Auftritt (4.5): Das Bild dunkelt leicht ab, der Name springt als großes Banner herein (Overshoot-Pop).
   * Nach `ms` vorbei; Tippen oder Klicken überspringt.
   */
  bossIntro(title: string, sub: string, ms = 2200): void {
    this.intro?.remove();
    const card = h("div", { class: "bi-card" }, h("span", { text: sub }), h("b", { text: title }));
    const el = h("div", { class: "boss-intro" + (this.reduceMotion ? " calm" : ""), attrs: { role: "alert" } }, card);
    const close = () => {
      if (!el.isConnected || el.classList.contains("out")) return;
      el.classList.add("out");
      setTimeout(() => el.remove(), 260);
      if (this.intro === el) this.intro = null;
    };
    el.addEventListener("pointerdown", (e) => { e.stopPropagation(); e.preventDefault(); close(); });
    this.el.append(el);
    this.intro = el;
    setTimeout(close, ms);
  }

  /** Läuft gerade ein Boss-Auftritt? */
  get introOpen(): boolean { return !!this.intro; }

  /** Bananen, die gerade zum HUD fliegen (Obergrenze, damit „Großes Ernten“ die Seite nicht mit Elementen flutet). */
  private flying = 0;

  /**
   * Verkauf (4.5) und Ernte (Teil 3): Bananen fliegen im Bogen vom Feld ins HUD. x/y in Client-Pixeln.
   * Bei „Bewegung reduzieren“ entfällt der Flug (die schwebende Zahl bleibt).
   */
  coinArc(x: number, y: number, target: HTMLElement | null, n = 3, golden = false): void {
    if (this.reduceMotion || !target || typeof Element.prototype.animate !== "function" || this.flying > 16) return;
    const r = target.getBoundingClientRect();
    const tx = r.left + r.height * 0.5, ty = r.top + r.height * 0.5;
    for (let i = 0; i < n; i++) {
      const coin = h("i", { class: "sell-coin" + (golden ? " gold" : ""), html: icon(golden ? "goldbanane" : "banane") });
      document.body.append(coin);
      this.flying++;
      const mx = (x + tx) / 2 + (n > 1 ? i - 1 : 0) * 24, my = Math.min(y, ty) - 70 - i * 12;
      const a = coin.animate([
        { transform: `translate(${x}px, ${y}px) scale(.6)`, opacity: 0 },
        { transform: `translate(${x + (mx - x) * 0.25}px, ${y + (my - y) * 0.5}px) scale(1.1)`, opacity: 1, offset: 0.2 },
        { transform: `translate(${mx}px, ${my}px) scale(1)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${tx}px, ${ty}px) scale(.7)`, opacity: 0.9 },
      ], { duration: 520 + i * 60, delay: i * 60, easing: "cubic-bezier(.45,0,.55,1)", fill: "both" });
      a.onfinish = () => {
        coin.remove();
        this.flying--;
        if (i === n - 1) { target.classList.remove("hop"); void target.offsetWidth; target.classList.add("hop"); }
      };
      a.oncancel = () => { coin.remove(); this.flying--; };
    }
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

// Banner, Hinweise, Menüs über dem Spielfeld.
import { button, h } from "./dom";
import { icon } from "./icons";
import { blattband } from "./komponenten";
import { rankaSvg } from "./ranka";

export class Overlays {
  readonly el: HTMLElement;
  /** Meldungen (Teil 4): oben mittig gestapelt, höchstens drei. Ohne offenes Fenster hängen sie unter der Rundenvorschau (`mitte`). */
  readonly meldungen: HTMLElement;
  mitte: HTMLElement | null = null;
  private zuletzt = new Map<string, { el: HTMLElement; t: number }>();
  private bannerEl: HTMLElement;
  private vignette: HTMLElement;
  private modal: HTMLElement | null = null;
  private onEsc: (() => void) | null = null;
  private intro: HTMLElement | null = null;
  reduceMotion = false;

  constructor() {
    this.meldungen = h("div", { class: "meldungen", attrs: { role: "status", "aria-live": "polite" } });
    this.bannerEl = h("div", { class: "banner-wrap", attrs: { "aria-live": "polite" } });
    this.vignette = h("div", { class: "vignette" });
    this.el = h("div", { class: "overlays" }, this.vignette, this.bannerEl, this.meldungen);
  }

  /** Meldung für 2,5 s; mit `on` antippbar (löst aus und schließt). Dieselbe Meldung erscheint höchstens einmal je Sekunde. */
  toast(text: string, ms = 2500, opts: { icon?: string; bild?: string; info?: boolean; on?: () => void } = {}): void {
    const now = performance.now(), alt = this.zuletzt.get(text);
    if (alt && now - alt.t < 1000 && alt.el.isConnected) return;
    alt?.el.remove();
    const ziel = this.mitte && !this.modal && !this.ueberAllem ? this.mitte : this.el;
    if (this.meldungen.parentElement !== ziel) ziel.append(this.meldungen);
    const el = h("div", { class: "toast" + (opts.info ? " info" : "") }, opts.bild ? h("img", { attrs: { src: opts.bild, alt: "" } }) : opts.icon ? h("span", { html: icon(opts.icon) }) : null, h("span", { text }));
    const weg = () => { if (el.classList.contains("weg")) return; el.classList.add("weg"); setTimeout(() => el.remove(), 170); };
    el.addEventListener("pointerdown", (e) => e.stopPropagation());
    // Nur Meldungen mit Aktion fangen Tipps ab; die übrigen liegen über dem Feld und dürfen dort nichts blockieren.
    if (opts.on) { el.classList.add("tippbar"); el.addEventListener("click", () => { weg(); opts.on!(); }); }
    this.meldungen.append(el);
    this.zuletzt.set(text, { el, t: now });
    if (this.zuletzt.size > 24) for (const [k, z] of this.zuletzt) if (!z.el.isConnected) this.zuletzt.delete(k);
    while (this.meldungen.childElementCount > 3) this.meldungen.firstElementChild!.remove();
    setTimeout(weg, ms);
  }
  /** Nimmt eine Meldung vorzeitig weg (z. B. „Tipp aufs Feld …“, sobald der Turm steht). */
  toastWeg(text: string): void { this.zuletzt.get(text)?.el.remove(); }

  /** Ein Bildschirm liegt über der Partie (Ergebnis): Meldungen dann ganz oben zeigen. */
  ueberAllem = false;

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
  menu(title: string, text: string | HTMLElement, buttons: { label: string; icon?: string; cls?: string; hinweis?: string; on: () => void }[], cls = "", onEsc: (() => void) | null = null): HTMLElement {
    this.closeModal();
    this.onEsc = onEsc;
    const card = h("div", { class: "card mit-band pop " + cls, attrs: { role: "dialog", "aria-modal": "true", "aria-label": title } },
      blattband(title),
      typeof text === "string" ? (text ? h("p", { text }) : null) : text,
    );
    const row = h("div", { class: "card-btns" });
    for (const b of buttons) row.append(button("big-btn " + (b.cls || ""), (b.icon ? icon(b.icon) : "") + `<span>${b.label}${b.hinweis ? `<small>${b.hinweis}</small>` : ""}</span>`, b.on));
    card.append(row);
    const m = h("div", { class: "modal" }, card);
    m.addEventListener("pointerdown", (e) => e.stopPropagation());
    this.modal = m;
    this.el.append(m);
    (row.querySelector("button") as HTMLButtonElement | null)?.focus();
    return card;
  }
}

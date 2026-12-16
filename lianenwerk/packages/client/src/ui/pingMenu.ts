// Ping-Radialmenü (12.3): langes Drücken auf freie Fläche, Alt+Klick oder Mittelklick öffnet drei Marker im Kreis.
import { MARK_KINDS, MARK_TEXT, type MarkKind } from "@sim/net/protocol";
import { button, h } from "./dom";
import { icon } from "./icons";

const MARK_ICON: Record<MarkKind, string> = { achtung: "achtung", bauen: "bauen", hilfe: "hilfe" };

export class PingMenu {
  readonly el: HTMLElement;
  private pick: ((k: MarkKind) => void) | null = null;
  private onDoc = (e: PointerEvent) => { if (!this.el.hidden && !this.el.contains(e.target as Node)) this.close(); };

  constructor() {
    this.el = h("div", { class: "ping-menu", attrs: { hidden: "", role: "menu", "aria-label": "Marker setzen" } });
    MARK_KINDS.forEach((k, i) => {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / MARK_KINDS.length;
      const b = button("pm-btn pm-" + k, icon(MARK_ICON[k]) + `<span>${MARK_TEXT[k]}</span>`, () => { const f = this.pick; this.close(); f?.(k); }, MARK_TEXT[k]);
      b.setAttribute("role", "menuitem");
      b.style.setProperty("--dx", (Math.cos(a) * 70).toFixed(1) + "px");
      b.style.setProperty("--dy", (Math.sin(a) * 70).toFixed(1) + "px");
      this.el.append(b);
    });
    this.el.append(h("i", { class: "pm-dot" }));
    this.el.addEventListener("pointerdown", (e) => e.stopPropagation());
    document.addEventListener("pointerdown", this.onDoc, true);
  }

  get open(): boolean { return !this.el.hidden; }

  show(clientX: number, clientY: number, pick: (k: MarkKind) => void): void {
    this.pick = pick;
    const pad = 110;
    this.el.style.left = Math.max(pad, Math.min(window.innerWidth - pad, clientX)) + "px";
    this.el.style.top = Math.max(pad, Math.min(window.innerHeight - pad, clientY)) + "px";
    this.el.hidden = false;
    this.el.classList.remove("show"); void this.el.offsetWidth; this.el.classList.add("show");
    (this.el.querySelector("button") as HTMLButtonElement | null)?.focus({ preventScroll: true });
  }

  close(): void { this.el.hidden = true; this.pick = null; }

  dispose(): void { document.removeEventListener("pointerdown", this.onDoc, true); this.el.remove(); }
}

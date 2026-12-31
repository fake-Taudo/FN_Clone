// Kleine DOM-Helfer ohne Framework.
type Child = Node | string | null | undefined | false;

export interface HProps {
  class?: string;
  text?: string;
  html?: string;
  title?: string;
  attrs?: Record<string, string>;
  style?: Partial<CSSStyleDeclaration> | Record<string, string>;
  on?: { [K in keyof HTMLElementEventMap]?: (ev: HTMLElementEventMap[K]) => void };
}

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: HProps = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (props.class) el.className = props.class;
  if (props.text !== undefined) el.textContent = props.text;
  if (props.html !== undefined) el.innerHTML = props.html;
  if (props.title) el.title = props.title;
  if (props.attrs) for (const [k, v] of Object.entries(props.attrs)) el.setAttribute(k, v);
  if (props.style) {
    for (const [k, v] of Object.entries(props.style)) {
      if (k.startsWith("--")) el.style.setProperty(k, String(v));
      else (el.style as unknown as Record<string, string>)[k] = String(v);
    }
  }
  if (props.on) {
    for (const [k, fn] of Object.entries(props.on)) el.addEventListener(k, fn as EventListener);
  }
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    el.append(typeof c === "string" ? document.createTextNode(c) : c);
  }
  return el;
}

/** Knopf mit Plastik-Glanz; drückt beim Tippen ein (CSS). */
export function button(cls: string, inner: string, onClick: (ev: MouseEvent) => void, label?: string): HTMLButtonElement {
  const b = h("button", { class: "btn " + cls, html: inner, attrs: { type: "button" } });
  if (label) { b.setAttribute("aria-label", label); b.title = label; }
  b.addEventListener("click", (ev) => { ev.stopPropagation(); onClick(ev); });
  return b;
}

export function fmtInt(n: number): string {
  return Math.round(n).toLocaleString("de-DE");
}

/**
 * Startet die CSS-Bewegung einer Klasse neu, auch wenn sie noch läuft. `getAnimations` bringt nur die Stile auf Stand
 * und misst kein Layout (Kapitel 9: keine Layout-Messungen im Spiel-Loop).
 */
export function neuStarten(el: HTMLElement, cls: string, ...weg: string[]): void {
  el.classList.remove(cls, ...weg);
  if (typeof el.getAnimations === "function") el.getAnimations(); else void el.offsetWidth;
  el.classList.add(cls);
}

/** Zahl rollt weich zum Zielwert (Count-Tween, 0,3 s) und hüpft kurz. */
export class Counter {
  private shown = 0;
  private from = 0;
  private to = 0;
  private t0 = 0;
  constructor(private el: HTMLElement, private dur = 0.3) {}
  /** Ab diesem Wert steht nur „∞“ da (Sandkasten). */
  private text(v: number): string { return v >= 9_999_999 ? "∞" : fmtInt(v); }
  set(v: number, now: number): void {
    if (v === this.to) return;
    this.from = this.shown;
    this.to = v;
    this.t0 = now;
    neuStarten(this.el, "hop");
  }
  jump(v: number): void { this.shown = this.from = this.to = v; this.el.textContent = this.text(v); }
  update(now: number): void {
    if (this.shown === this.to) return;
    const k = Math.min(1, (now - this.t0) / this.dur);
    const e = 1 - Math.pow(1 - k, 3);
    this.shown = k >= 1 ? this.to : this.from + (this.to - this.from) * e;
    this.el.textContent = this.text(this.shown);
  }
}

/** Lange Affennamen an der Wortfuge trennbar machen („Scharfschützen-affe“); nicht jeder Browser trennt deutsche Wörter selbst. */
export const silben = (name: string): string => name.replace(/(?<=\p{L}{4})(?=(?:werfer|schützen?|affe|plantage|pionier|zähmer|verschrotter|pilot|flieger|wächter)(?:\P{L}|$|affe|ass))/giu, "\u00AD");

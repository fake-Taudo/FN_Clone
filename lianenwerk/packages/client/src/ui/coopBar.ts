// Koop-Spielerleiste unter den Pillen oben links (Teil 4, 7.11): Spieler mit Farbe und Form, Bananen, Ping, Host, Bereit.
// Ein Tipp auf einen Mitspieler öffnet „Bananen schicken“ mit Schnellwahl und Regler. Dazu Schnell-Chat und Emotes als Sprechblasen, Bananenflug und Sende-Protokoll.
import type { Hud } from "@sim/snapshot";
import { EMOTES, PING_WARN_MS, PLAYER_LOOKS, QUICK_CHAT, type LobbyPlayer, type PlayerShape, type RoomView } from "@sim/net/protocol";
import { button, fmtInt, h, neuStarten } from "./dom";
import { icon } from "./icons";
import { TEXTS, fill } from "@sim/texts";

const INK = "#2B2D42";

/** Form eines Spielers als kleines SVG mit dunkler Kontur (auch Weiß bleibt auf hellem Grund sichtbar). */
export function shapeSvg(form: PlayerShape, farbe: string, cls = ""): string {
  const body = form === "kreis" ? `<circle cx="12" cy="12" r="8.5"/>`
    : form === "quadrat" ? `<rect x="4" y="4" width="16" height="16" rx="2.5"/>`
      : form === "dreieck" ? `<path d="M12 3L21.5 19.5h-19z"/>`
        : `<path d="M12 2l2.8 6.1 6.7.7-5 4.5 1.4 6.6L12 16.6 6.1 19.9l1.4-6.6-5-4.5 6.7-.7z"/>`;
  return `<svg class="pl-shape ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g fill="${farbe}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round">${body}</g></svg>`;
}

export function lookOf(slot: number) { return PLAYER_LOOKS[slot] || PLAYER_LOOKS[0]; }

export interface CoopBarActions {
  send(to: string, n: number): void;
  chat(i: number): void;
  emote(i: number): void;
}

interface Item { el: HTMLElement; kerne: HTMLElement; ping: HTMLElement; state: HTMLElement; bubble: HTMLElement; key: string; bubbleTimer: number }

const QUICK_AMOUNTS = [50, 100, 250];

export class CoopBar {
  readonly el: HTMLElement;
  private list: HTMLElement;
  private logEl: HTMLElement;
  private chatBtn: HTMLButtonElement;
  private items = new Map<string, Item>();
  private pop: HTMLElement | null = null;
  private popKind: "send" | "chat" | null = null;
  private room: RoomView | null = null;
  private kerneOf = new Map<string, number>();
  private phase = "";
  private lastSay = 0;
  /** Senden-Dialog: Empfänger und Betrag. */
  private sendTo = "";
  private sendN = 0;
  private sendUi: { range: HTMLInputElement; num: HTMLElement; ok: HTMLButtonElement; who: HTMLElement } | null = null;
  reduceMotion = false;
  private onDoc = (e: PointerEvent) => { if (this.pop && !this.pop.contains(e.target as Node) && !(e.target as HTMLElement).closest(".cb-btn, .pl-item")) this.closePop(); };

  /** @param kannSenden In „Luftablassen“ und im Sandkasten gibt es nichts zu verschicken: Die Mitspieler sind dann nur Anzeigen. */
  constructor(private me: string, private act: CoopBarActions, private kannSenden = true) {
    this.list = h("div", { class: "cb-list", attrs: { role: "group", "aria-label": "Mitspieler" } });
    this.chatBtn = button("cb-btn", icon("chat") + "<span>Chat</span>", () => this.toggle("chat"), "Schnell-Chat und Emotes");
    this.logEl = h("div", { class: "cb-log", attrs: { "aria-live": "polite" } });
    this.el = h("div", { class: "coop-bar" }, this.list, this.chatBtn, this.logEl);
    this.el.addEventListener("pointerdown", (e) => e.stopPropagation());
    document.addEventListener("pointerdown", this.onDoc, true);
  }

  /** Eintrag eines Spielers (Ziel für Bananen, die ihm ein Mitspieler einsammelt). */
  itemEl(id: string): HTMLElement | null { return this.items.get(id)?.el ?? null; }

  get myKerne(): number { return this.kerneOf.get(this.me) ?? 0; }

  /** Pro Bild: Raumansicht (Lobby-Daten) und HUD (Kerne). Baut nur bei Änderungen neu. */
  update(room: RoomView | null, hud: Hud | null): void {
    if (!room) return;
    this.room = room;
    this.phase = hud?.phase || "";
    if (hud) for (const p of hud.players) this.kerneOf.set(p.id, p.kerne);
    const seen = new Set<string>();
    for (const p of room.players) {
      seen.add(p.id);
      let it = this.items.get(p.id);
      if (!it) { it = this.makeItem(p); this.items.set(p.id, it); }
      this.fill(it, p);
    }
    for (const [id, it] of this.items) if (!seen.has(id)) { it.el.remove(); this.items.delete(id); }
    // Reihenfolge nach Platz
    const order = room.players.slice().sort((a, b) => a.slot - b.slot);
    order.forEach((p, i) => { const el = this.items.get(p.id)!.el; if (this.list.children[i] !== el) this.list.insertBefore(el, this.list.children[i] || null); });
    if (this.popKind === "send") this.refreshSend();
  }

  private makeItem(p: LobbyPlayer): Item {
    const look = lookOf(p.slot);
    const kerne = h("b", { class: "pl-kerne" });
    const ping = h("span", { class: "pl-ping" });
    const state = h("span", { class: "pl-state" });
    const bubble = h("div", { class: "pl-bubble", attrs: { hidden: "" } });
    const ich = p.id === this.me;
    const fest = ich || !this.kannSenden;
    const el = h(fest ? "div" : "button", { class: "pl-item" + (ich ? " me" : ""), title: fest ? p.name : `${p.name}: ${TEXTS.ui.koop.senden}`, attrs: fest ? { role: "group" } : { type: "button" }, style: { "--pc": look.farbe } as Record<string, string> },
      h("span", { class: "pl-av", html: shapeSvg(look.form, look.farbe) }),
      h("span", { class: "pl-main" }, h("span", { class: "pl-name", text: p.name }, p.id === this.me ? h("span", { class: "sr-only", text: " (du)" }) : null), h("span", { class: "pl-sub" }, h("span", { class: "pl-k", html: icon("banane") }), kerne, ping)),
      fest ? null : h("span", { class: "pl-geben", html: icon("senden"), attrs: { "aria-hidden": "true" } }),
      state, bubble);
    if (!fest) el.addEventListener("click", () => this.schicken(p.id));
    return { el, kerne, ping, state, bubble, key: "", bubbleTimer: 0 };
  }

  private fill(it: Item, p: LobbyPlayer): void {
    const k = this.kerneOf.get(p.id);
    const showReady = this.phase === "bau" && !p.host && p.status === "da";
    const key = [p.name, k, p.ping, p.status, p.hold, p.host, p.ready && showReady].join("|");
    if (key === it.key) return;
    it.key = key;
    it.kerne.textContent = k === undefined ? "–" : fmtInt(k);
    const warn = p.ping >= PING_WARN_MS;
    it.ping.innerHTML = p.status === "da" && p.ping > 0 ? `${warn ? icon("achtung", "pl-warn") : ""}${p.ping} ms` : "";
    it.ping.classList.toggle("warn", warn);
    it.ping.title = warn ? "Hohe Latenz: Aktionen kommen verzögert an" : "Latenz";
    it.el.classList.toggle("away", p.status !== "da");
    it.el.classList.toggle("host", p.host);
    let st = "";
    if (p.status === "getrennt") st = `<em class="pl-gone">getrennt${p.hold !== undefined ? " · " + p.hold + " s" : ""}</em>`;
    else if (p.status === "weg") st = `<em class="pl-gone">weg</em>`;
    else {
      if (p.host) st += `<span class="pl-host" title="Host">${icon("krone")}</span>`;
      if (p.ready && showReady) st += `<span class="pl-ready" title="Bereit">${icon("haken")}</span>`;
    }
    it.state.innerHTML = st;
    it.el.setAttribute("aria-label", fill(TEXTS.ui.koop.spielerAria, { name: p.name, host: p.host ? ", Host" : "", n: k ?? 0, status: p.status !== "da" ? ", " + p.status : "" }));
  }

  /** Sprechblase über einem Spieler (3 s). */
  bubble(id: string, kind: "chat" | "emote", i: number): void {
    const it = this.items.get(id);
    if (!it) return;
    const b = it.bubble;
    if (kind === "chat") { b.className = "pl-bubble"; b.textContent = QUICK_CHAT[i] || ""; }
    else { b.className = "pl-bubble emo"; b.innerHTML = icon(`emo_${EMOTES[i]?.id || "lachen"}`); b.title = EMOTES[i]?.name || ""; }
    b.hidden = false;
    neuStarten(b, "show");
    clearTimeout(it.bubbleTimer);
    it.bubbleTimer = window.setTimeout(() => { b.hidden = true; }, 3200);
  }

  /** „Anna → Ben: 250“ für alle, Bananen fliegen zum Empfänger (12.2). */
  transfer(from: string, to: string, n: number): void {
    const name = (id: string) => this.room?.players.find((p) => p.id === id)?.name || "?";
    const form = (id: string) => { const p = this.room?.players.find((q) => q.id === id); return p ? shapeSvg(lookOf(p.slot).form, lookOf(p.slot).farbe) : ""; };
    const line = h("div", { class: "cb-line", html: `${form(from)}<b></b><span>→</span>${form(to)}<b></b>${icon("banane")}<span>${fmtInt(n)}</span>` });
    const bs = line.querySelectorAll("b");
    bs[0].textContent = name(from);
    bs[1].textContent = name(to);
    this.logEl.prepend(line);
    while (this.logEl.childElementCount > 3) this.logEl.lastElementChild!.remove();
    setTimeout(() => line.classList.add("out"), 4200);
    setTimeout(() => line.remove(), 4700);
    this.flyCoins(from, to, n);
  }

  private flyCoins(from: string, to: string, n: number): void {
    const a = this.items.get(from)?.el, b = this.items.get(to)?.el;
    if (!a || !b || this.reduceMotion) { if (b) neuStarten(b, "got"); return; }
    const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    const count = Math.max(3, Math.min(9, Math.round(Math.log2(n + 1))));
    for (let i = 0; i < count; i++) {
      const c = h("i", { class: "fly-coin", html: icon("banane") });
      const x0 = ra.left + 22, y0 = ra.top + ra.height / 2, x1 = rb.left + 22, y1 = rb.top + rb.height / 2;
      c.style.left = x0 + "px"; c.style.top = y0 + "px";
      document.body.append(c);
      const lift = 40 + Math.random() * 30;
      const anim = c.animate([
        { transform: "translate(-50%,-50%) scale(.6)", opacity: 0 },
        { transform: `translate(calc(-50% + ${(x1 - x0) / 2}px), calc(-50% + ${(y1 - y0) / 2 + lift}px)) scale(1)`, opacity: 1, offset: 0.5 },
        { transform: `translate(calc(-50% + ${x1 - x0}px), calc(-50% + ${y1 - y0}px)) scale(.7)`, opacity: 0.9 },
      ], { duration: 650, delay: i * 70, easing: "cubic-bezier(.3,.7,.4,1)", fill: "backwards" });
      anim.onfinish = () => { c.remove(); if (i === count - 1) { neuStarten(b, "got"); } };
    }
  }

  // ---------------- Fenster ----------------

  /** Tipp auf einen Mitspieler: Fenster mit ihm als Empfänger; derselbe Tipp noch einmal schließt es wieder. */
  private schicken(id: string): void {
    if (this.room?.players.find((p) => p.id === id)?.status === "weg") return;
    const zu = this.popKind === "send" && this.sendTo === id;
    this.closePop();
    if (zu) return;
    this.sendTo = id;
    this.openSend();
  }

  private toggle(kind: "send" | "chat"): void {
    if (this.popKind === kind) { this.closePop(); return; }
    this.closePop();
    if (kind === "send") this.openSend(); else this.openChat();
  }

  closePop(): void { this.pop?.remove(); this.pop = null; this.popKind = null; this.sendUi = null; }

  get popOpen(): boolean { return !!this.pop; }

  private openSend(): void {
    const room = this.room;
    if (!room) return;
    const others = room.players.filter((p) => p.id !== this.me && p.status !== "weg");
    if (!others.length) return;
    if (!others.some((p) => p.id === this.sendTo)) this.sendTo = others[0].id;
    this.sendN = Math.min(this.myKerne, 100);
    const who = h("div", { class: "sd-who", attrs: { role: "radiogroup", "aria-label": "Empfänger" } });
    const range = h("input", { class: "sd-range", attrs: { type: "range", min: "0", step: "5", "aria-label": "Betrag" } }) as HTMLInputElement;
    const num = h("b", { class: "sd-num" });
    const ok = button("big-btn primary sd-ok", icon("senden") + `<span>${TEXTS.ui.koop.schicken}</span>`, () => {
      if (this.sendN <= 0 || this.sendN > this.myKerne) return;
      this.act.send(this.sendTo, this.sendN);
      this.closePop();
    });
    range.addEventListener("input", () => { this.sendN = Number(range.value); this.refreshSend(); });
    const quick = h("div", { class: "sd-quick" });
    for (const v of QUICK_AMOUNTS) quick.append(button("sd-q", `${icon("banane")}<span>${v}</span>`, () => { this.sendN = Math.min(v, this.myKerne); this.refreshSend(); }));
    quick.append(button("sd-q all", `<span>${TEXTS.ui.koop.alle}</span>`, () => { this.sendN = this.myKerne; this.refreshSend(); }));
    this.pop = h("div", { class: "cb-pop send-pop", attrs: { role: "dialog", "aria-label": TEXTS.ui.koop.senden } },
      h("h3", { text: TEXTS.ui.koop.senden }), who, quick, h("div", { class: "sd-amount" }, range, h("span", { class: "sd-val", html: icon("banane") }, num)),
      h("p", { class: "sd-note", text: TEXTS.ui.koop.sendenNotiz }), ok);
    this.sendUi = { range, num, ok, who };
    this.popKind = "send";
    this.el.append(this.pop);
    this.refreshSend();
  }

  private refreshSend(): void {
    const ui = this.sendUi, room = this.room;
    if (!ui || !room) return;
    const max = this.myKerne;
    this.sendN = Math.max(0, Math.min(this.sendN, max));
    ui.range.max = String(max);
    ui.range.value = String(this.sendN);
    ui.num.textContent = fmtInt(this.sendN);
    ui.ok.disabled = this.sendN <= 0;
    const others = room.players.filter((p) => p.id !== this.me && p.status !== "weg");
    const key = others.map((p) => p.id + p.name + (p.id === this.sendTo)).join();
    if (ui.who.dataset.key !== key) {
      ui.who.dataset.key = key;
      ui.who.innerHTML = "";
      for (const p of others) {
        const look = lookOf(p.slot);
        const b = button("sd-p" + (p.id === this.sendTo ? " on" : ""), shapeSvg(look.form, look.farbe) + "<span></span>", () => { this.sendTo = p.id; this.refreshSend(); });
        b.querySelector("span")!.textContent = p.name;
        b.setAttribute("role", "radio");
        b.setAttribute("aria-checked", String(p.id === this.sendTo));
        ui.who.append(b);
      }
    }
  }

  private openChat(): void {
    const say = (fn: () => void) => {
      const now = performance.now();
      if (now - this.lastSay < 1000) return;
      this.lastSay = now;
      fn();
      this.closePop();
    };
    const lines = h("div", { class: "ch-lines" });
    QUICK_CHAT.forEach((t, i) => { const b = button("ch-line", "", () => say(() => this.act.chat(i))); b.textContent = t; lines.append(b); });
    const emos = h("div", { class: "ch-emos" });
    EMOTES.forEach((e, i) => emos.append(button("ch-emo", icon(`emo_${e.id}`), () => say(() => this.act.emote(i)), e.name)));
    this.pop = h("div", { class: "cb-pop chat-pop", attrs: { role: "dialog", "aria-label": "Schnell-Chat" } }, h("h3", { text: "Schnell-Chat" }), emos, lines);
    this.popKind = "chat";
    this.el.append(this.pop);
  }

  dispose(): void {
    document.removeEventListener("pointerdown", this.onDoc, true);
    for (const it of this.items.values()) clearTimeout(it.bubbleTimer);
    this.closePop();
  }
}

// Koop (12.1): „Zusammen spielen“ → Raum erstellen oder beitreten → Lobby → Partie → Statistik → Nochmal/Lobby/Hauptmenü.
// Der CoopHub hält die Verbindung über alle Bildschirme hinweg; die Bildschirme selbst schließen sie nie.
import type { Content } from "@sim/content";
import {
  FAIL_TEXT, MAX_PLAYERS, PING_WARN_MS, isRoomCode, normalizeCode,
  type Beute, type LobbyPlayer, type RoomView, type ServerMsg, type StartInfo,
} from "@sim/net/protocol";
import { CoopClient, hasWebSocket, type CoopStatus } from "../net/coopClient";
import { koopServerUrl } from "../appInfo";
import { GameSession, type SessionExit } from "../game/session";
import { mapPreview } from "../render/preview";
import { profile } from "../store/app";
import { lookOf, shapeSvg } from "../ui/coopBar";
import { button, h } from "../ui/dom";
import { icon } from "../ui/icons";
import { rankaSvg } from "../ui/ranka";

export interface CoopHubDeps {
  app: HTMLElement;
  content: Content;
  /** Bildschirm wechseln (der alte wird entsorgt). */
  show(next: () => { dispose(): void }): void;
  /** Zurück ins Hauptmenü (der Hub ist dann schon geschlossen). */
  home(note?: string): void;
  /** Die laufende Partie melden (für Daten-Einstellungen und Entwicklermenü). */
  setSession(s: GameSession | null): void;
  lastMap(): string | null;
}

const BEUTE_TEXT: Record<Beute, { name: string; text: string }> = {
  verursacher: { name: "Verursacher", text: "Kerne gehen an den Besitzer des Turms, der die Hülle zerstört." },
  geteilt: { name: "Gleichmäßig geteilt", text: "Kerne werden durch die Spielerzahl geteilt, der Rest geht an den Verursacher." },
};

/** Türme, die dieser Spieler selbst freigeschaltet hat (12.2: jeder baut nur seine eigenen). */
function myTowers(c: Content): string[] { return c.towers.filter((t) => profile.isUnlocked("turm", t.id)).map((t) => t.id); }

export function inviteLink(code: string): string { return `${location.origin}${location.pathname}?raum=${code}`; }

async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* ältere Browser */ }
  try {
    const ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.append(ta); ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch { return false; }
}

export class CoopHub {
  client: CoopClient | null = null;
  private off: (() => void)[] = [];
  private session: GameSession | null = null;
  private sessionSeed = -1;
  private screen: "start" | "lobby" | "spiel" = "start";
  private closed = false;

  constructor(private d: CoopHubDeps) {}

  /** Einstieg; mit Code (Einladungslink) wird sofort beigetreten. */
  open(code?: string): void {
    this.screen = "start";
    this.d.show(() => new CoopStart(this.d.app, this, code));
  }

  get content(): Content { return this.d.content; }

  private ensure(): CoopClient {
    if (this.client && this.client.status.state !== "beendet" && this.client.status.state !== "aus") return this.client;
    for (const f of this.off) f();
    this.off = [];
    const cc = new CoopClient(this.d.content, koopServerUrl());
    this.client = cc;
    this.off.push(cc.on((m) => this.onMsg(m)));
    return cc;
  }

  create(): void {
    const c = this.d.content;
    const maps = c.maps.filter((m) => profile.isUnlocked("karte", m.id));
    const last = this.d.lastMap();
    const map = maps.find((m) => m.id === last)?.id || maps[0]?.id || c.maps[0].id;
    const mode = profile.isUnlocked("modus", "mittel") ? "mittel" : "leicht";
    this.ensure().create(profile.value.name, myTowers(c), { map, mode, beute: "verursacher" });
  }

  join(code: string): void { this.ensure().join(code, profile.value.name, myTowers(this.d.content)); }

  private onMsg(m: ServerMsg): void {
    if (this.closed) return;
    if (m.t === "welcome" && this.screen === "start") this.showLobby();
    else if (m.t === "start") this.startGame(m.info);
  }

  showLobby(): void {
    this.screen = "lobby";
    this.session = null;
    this.sessionSeed = -1;
    this.d.setSession(null);
    this.d.show(() => new LobbyScreen(this.d.app, this.d.content, this));
  }

  private startGame(info: StartInfo): void {
    const cc = this.client;
    if (!cc) return;
    // Wiederverbinden mitten in der Partie: Startdaten kommen erneut, die Partie läuft aber weiter
    if (this.session && this.sessionSeed === info.runSeed) return;
    this.screen = "spiel";
    this.sessionSeed = info.runSeed;
    this.d.show(() => {
      const s = new GameSession(this.d.app, this.d.content, {
        mapId: info.mapId, modeId: info.modeId, seed: info.runSeed, playerName: profile.value.name, coop: { client: cc, info },
      }, (a) => this.onExit(a));
      this.session = s;
      this.d.setSession(s);
      return s;
    });
  }

  private onExit(a: SessionExit): void {
    const cc = this.client;
    if (a === "home" || !cc || cc.status.state === "beendet") { this.leave(); return; }
    if (a === "restart") { if (cc.isHost) cc.msg({ t: "again" }); return; }
    // „lobby“ (und „maps“): Der Host holt alle in die Lobby zurück, Gäste warten dort auf ihn
    if (cc.isHost && cc.room?.phase === "ende") cc.msg({ t: "lobby" });
    this.showLobby();
  }

  /** Raum verlassen, Verbindung schließen, Hauptmenü. */
  leave(note?: string): void {
    this.dispose();
    this.d.home(note);
  }

  dispose(): void {
    if (this.closed) return;
    this.closed = true;
    for (const f of this.off) f();
    this.off = [];
    this.client?.leave();
    this.client = null;
    this.d.setSession(null);
  }
}

// ---------------------------------------------------------------------------
// Einstieg: Raum erstellen oder beitreten (12.1 Nr. 1–3)
// ---------------------------------------------------------------------------

class CoopStart {
  readonly el: HTMLElement;
  private input: HTMLInputElement;
  private joinBtn: HTMLButtonElement;
  private createBtn: HTMLButtonElement;
  private statusEl: HTMLElement;
  private off: (() => void)[] = [];
  private busy = false;
  private onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !(e.target as HTMLElement).closest("input")) { e.preventDefault(); this.hub.leave(); } };

  constructor(parent: HTMLElement, private hub: CoopHub, code?: string) {
    const ws = hasWebSocket();
    this.input = h("input", {
      class: "co-code",
      attrs: { type: "text", inputmode: "text", autocapitalize: "characters", autocomplete: "off", spellcheck: "false", maxlength: "64", placeholder: "K7M2QD", "aria-label": "Einladungscode (6 Zeichen)" },
    }) as HTMLInputElement;
    this.input.addEventListener("input", () => this.cleanInput());
    this.input.addEventListener("keydown", (e) => { if (e.key === "Enter") this.doJoin(); });
    const paste = button("co-paste", icon("einfuegen") + "<span>Einfügen</span>", () => void this.paste(), "Code aus der Zwischenablage einfügen");
    if (!navigator.clipboard || typeof navigator.clipboard.readText !== "function") paste.hidden = true;
    this.joinBtn = button("big-btn primary", icon("weiter") + "<span>Beitreten</span>", () => this.doJoin());
    this.createBtn = button("big-btn primary", icon("krone") + "<span>Raum erstellen</span>", () => this.doCreate());
    this.statusEl = h("div", { class: "co-status", attrs: { role: "status", "aria-live": "polite", hidden: "" } });
    const name = profile.value.name;
    this.el = h("div", { class: "screen coop-screen" },
      h("div", { class: "co-top" },
        button("round-btn", icon("zurueck"), () => this.hub.leave(), "Zurück zum Hauptmenü"),
        h("div", {}, h("h1", { text: "Zusammen spielen" }), h("p", { class: "co-sub", text: "Bis zu vier Affen-Techniker an einer Karte, ein gemeinsamer Herzbaum. Jeder hat eigene Kerne und kann sie verschenken." })),
      ),
      h("p", { class: "co-name", html: `${icon("profil")}<span>Du spielst als <b></b>. Den Namen änderst du im Profil.</span>` }),
      ws ? h("div", { class: "co-cards" },
        h("section", { class: "co-card" },
          h("h2", { html: icon("krone") + "<span>Raum erstellen</span>" }),
          h("p", { text: "Du bist Host: Du wählst Karte, Modus und Beute-Regel und startest die Runden. Deine Freunde treten mit dem Code bei." }),
          this.createBtn),
        h("section", { class: "co-card" },
          h("h2", { html: icon("zusammen") + "<span>Raum beitreten</span>" }),
          h("p", { text: "Gib den Code aus 6 Zeichen ein oder füge den Einladungslink ein." }),
          h("div", { class: "co-code-row" }, this.input, paste),
          this.joinBtn),
      ) : h("div", { class: "co-card co-nows" }, h("h2", { text: "Koop geht in diesem Browser nicht" }), h("p", { text: "Dein Browser kann keine WebSocket-Verbindung aufbauen. Solo kannst du ganz normal spielen." })),
      this.statusEl,
      h("p", { class: "co-privacy", text: "Ohne Konto: Der Server kennt nur deinen Spielernamen und deine Befehle im Raum und speichert nichts." }),
    );
    (this.el.querySelector(".co-name b") as HTMLElement).textContent = name;
    parent.append(this.el);
    window.addEventListener("keydown", this.onKey);
    this.cleanInput();
    if (code) { this.input.value = code; this.cleanInput(); if (isRoomCode(this.input.value)) setTimeout(() => this.doJoin(), 0); }
    else setTimeout(() => this.createBtn.focus({ preventScroll: true }), 0);
  }

  private cleanInput(): void {
    const v = normalizeCode(this.input.value);
    if (v !== this.input.value) this.input.value = v;
    this.joinBtn.disabled = !isRoomCode(v) || this.busy;
    this.input.classList.toggle("ok", isRoomCode(v));
  }

  private async paste(): Promise<void> {
    try { this.input.value = await navigator.clipboard.readText(); this.cleanInput(); this.input.focus(); }
    catch { this.say("error", "Einfügen ging nicht. Tippe den Code einfach ein."); }
  }

  private watch(): void {
    for (const f of this.off) f();
    const cc = this.hub.client;
    if (!cc) return;
    this.off = [
      cc.onStatus((s) => this.onStatus(s)),
      cc.on((m) => { if (m.t === "fail") { this.setBusy(false); this.say("error", m.text || FAIL_TEXT[m.grund]); } }),
    ];
    this.onStatus(cc.status);
  }

  private doCreate(): void {
    if (this.busy) return;
    this.setBusy(true);
    this.hub.create();
    this.watch();
  }

  private doJoin(): void {
    const code = normalizeCode(this.input.value);
    if (!isRoomCode(code)) { this.say("error", FAIL_TEXT.code); return; }
    if (this.busy) return;
    this.setBusy(true);
    this.hub.join(code);
    this.watch();
  }

  private setBusy(on: boolean): void {
    this.busy = on;
    this.createBtn.disabled = on;
    this.cleanInput();
  }

  private onStatus(s: CoopStatus): void {
    if (s.state === "wecken") this.say("wake", s.text, s.progress);
    else if (s.state === "verbinden") this.say("info", s.text);
    else if (s.state === "getrennt") this.say("info", s.text);
    else if (s.state === "beendet") { this.setBusy(false); this.say("error", s.text); }
    else if (s.state === "offen" && this.busy) this.say("info", "Verbunden. Einen Moment …");
  }

  private say(kind: "info" | "wake" | "error", text: string, progress?: number): void {
    const el = this.statusEl;
    el.hidden = false;
    el.className = "co-status " + kind;
    if (kind === "wake") {
      let fill = el.querySelector(".boot-bar i") as HTMLElement | null;
      if (!fill || !el.classList.contains("wake")) {
        el.innerHTML = "";
        fill = h("i");
        el.append(h("div", { class: "co-ranka", html: rankaSvg() }), h("div", { class: "co-wake" }, h("p", { text }), h("div", { class: "boot-bar" }, fill)));
      }
      fill.style.width = Math.round((progress ?? 0) * 100) + "%";
      return;
    }
    el.innerHTML = "";
    el.append(h("span", { html: icon(kind === "error" ? "achtung" : "signal") }), h("p", { text }));
  }

  dispose(): void {
    for (const f of this.off) f();
    window.removeEventListener("keydown", this.onKey);
    this.el.remove();
  }
}

// ---------------------------------------------------------------------------
// Lobby (12.1 Nr. 4)
// ---------------------------------------------------------------------------

class LobbyScreen {
  readonly el: HTMLElement;
  private players: HTMLElement;
  private settingsEl: HTMLElement;
  private actions: HTMLElement;
  private statusEl: HTMLElement;
  private codeEl: HTMLElement;
  private off: (() => void)[] = [];
  private key = "";
  private toastEl: HTMLElement;
  private toastTimer = 0;
  private onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !(e.target as HTMLElement).closest("select")) { e.preventDefault(); this.askLeave(); } };
  private modal: HTMLElement | null = null;

  constructor(parent: HTMLElement, private c: Content, private hub: CoopHub) {
    const cc = hub.client!;
    this.codeEl = h("b", { class: "lb-code-txt" });
    this.players = h("div", { class: "lb-players", attrs: { role: "list", "aria-label": "Spieler im Raum" } });
    this.settingsEl = h("div", { class: "lb-settings" });
    this.actions = h("div", { class: "lb-actions" });
    this.statusEl = h("div", { class: "lb-status", attrs: { role: "status", "aria-live": "polite", hidden: "" } });
    this.toastEl = h("div", { class: "toast", attrs: { role: "status", "aria-live": "polite" } });
    const share = button("lb-btn", icon("teilen") + "<span>Link teilen</span>", () => void this.share(), "Einladungslink teilen");
    this.el = h("div", { class: "screen lobby-screen" },
      h("div", { class: "co-top" },
        button("round-btn", icon("zurueck"), () => this.askLeave(), "Raum verlassen"),
        h("div", { class: "lb-head" },
          h("h1", { text: "Lobby" }),
          h("div", { class: "lb-code" }, h("small", { text: "Einladungscode" }), this.codeEl,
            button("lb-btn", icon("kopieren") + "<span>Code kopieren</span>", () => void this.copyCode(), "Code in die Zwischenablage kopieren"), share)),
      ),
      h("div", { class: "lb-body" },
        h("section", { class: "lb-col" }, h("h2", { text: "Spieler" }), this.players),
        h("section", { class: "lb-col" }, h("h2", { text: "Partie" }), this.settingsEl),
      ),
      this.statusEl,
      this.actions,
      h("details", { class: "lb-rules" },
        h("summary", { text: "So funktioniert Koop" }),
        h("ul", {},
          h("li", { text: "Jeder hat eigene Kerne. Mit „Kerne senden“ hilfst du Mitspielern aus." }),
          h("li", { text: "Türme gehören dem, der sie baut (Ring in deiner Farbe). Mit „Mitspieler dürfen helfen“ dürfen andere dort aufrüsten." }),
          h("li", { text: "Nur der Host startet Runden und bestimmt Vorlauf, Pause und Auto-Start. Alle anderen zeigen mit „Bereit“, dass sie so weit sind." }),
          h("li", { text: "Mehr Spieler, mehr Rostlinge. Der Herzbaum gehört allen: Fällt er, verlieren alle." }),
          h("li", { text: "Verbindung weg? Deine Türme sind 2 Minuten geschützt, dann werden sie herrenlos und der Host kann sie übernehmen." }),
        )),
      this.toastEl,
    );
    parent.append(this.el);
    this.off.push(cc.on((m) => this.onMsg(m)), cc.onStatus((s) => this.onStatus(s)));
    window.addEventListener("keydown", this.onKey);
    this.render();
    this.onStatus(cc.status);
  }

  private get room(): RoomView | null { return this.hub.client?.room ?? null; }
  private get me(): string { return this.hub.client?.id ?? ""; }
  private get host(): boolean { return !!this.hub.client?.isHost; }

  private onMsg(m: ServerMsg): void {
    if (m.t === "room") this.render();
    else if (m.t === "notice") this.toast(m.text);
    else if (m.t === "chat" || m.t === "emote") this.render();
  }

  private onStatus(s: CoopStatus): void {
    const el = this.statusEl;
    if (s.state === "offen" || s.state === "aus") { el.hidden = true; return; }
    el.hidden = false;
    el.innerHTML = "";
    if (s.state === "beendet") {
      el.className = "lb-status error";
      el.append(h("span", { html: icon("achtung") }), h("p", { text: s.text }), button("big-btn", icon("haus") + "<span>Hauptmenü</span>", () => this.hub.leave()));
      this.actions.hidden = true;
      return;
    }
    el.className = "lb-status";
    el.append(h("span", { class: "cl-spin" }), h("p", { text: s.text }));
  }

  private render(): void {
    const room = this.room;
    if (!room) return;
    const key = JSON.stringify([room, this.me]);
    if (key === this.key) return;
    this.key = key;
    this.codeEl.textContent = room.code;
    this.renderPlayers(room);
    this.renderSettings(room);
    this.renderActions(room);
  }

  private renderPlayers(room: RoomView): void {
    const list = this.players;
    list.innerHTML = "";
    const bySlot = new Map(room.players.map((p) => [p.slot, p]));
    for (let slot = 0; slot < MAX_PLAYERS; slot++) {
      const p = bySlot.get(slot);
      const look = lookOf(slot);
      if (!p) {
        list.append(h("div", { class: "lb-p empty", attrs: { role: "listitem" } }, h("span", { class: "lb-av", html: shapeSvg(look.form, "#DDE3EE") }), h("span", { class: "lb-pname", text: "Freier Platz" })));
        continue;
      }
      list.append(this.playerRow(p, room));
    }
  }

  private playerRow(p: LobbyPlayer, room: RoomView): HTMLElement {
    const look = lookOf(p.slot);
    const name = h("span", { class: "lb-pname" }, h("b", { text: p.name }), p.id === this.me ? h("small", { text: " (du)" }) : null);
    const tags = h("span", { class: "lb-tags" });
    if (p.host) tags.append(h("span", { class: "lb-tag host", html: icon("krone") + "<span>Host</span>" }));
    if (p.status === "getrennt") tags.append(h("span", { class: "lb-tag gone", text: "getrennt" + (p.hold !== undefined ? ` · ${p.hold} s` : "") }));
    else if (p.status === "weg") tags.append(h("span", { class: "lb-tag gone", text: "weg" }));
    else if (!p.host && room.phase === "lobby") tags.append(h("span", { class: "lb-tag" + (p.ready ? " ready" : ""), html: p.ready ? icon("haken") + "<span>Bereit</span>" : "<span>Nicht bereit</span>" }));
    const warn = p.ping >= PING_WARN_MS;
    const ping = h("span", { class: "lb-ping" + (warn ? " warn" : ""), title: "Verbindungsqualität (Latenz)", html: p.status === "da" && p.ping > 0 ? `${icon(warn ? "achtung" : "signal")}<span>${p.ping} ms</span>` : "" });
    const row = h("div", { class: "lb-p" + (p.id === this.me ? " me" : "") + (p.status !== "da" ? " away" : ""), attrs: { role: "listitem" }, style: { "--pc": look.farbe } as Record<string, string> },
      h("span", { class: "lb-av", html: shapeSvg(look.form, look.farbe), title: look.name }), name, tags, ping);
    if (this.host && p.id !== this.me && room.phase === "lobby") {
      row.append(button("lb-kick", icon("schliessen"), () => this.askKick(p), `${p.name} aus dem Raum entfernen`));
    }
    return row;
  }

  private renderSettings(room: RoomView): void {
    const el = this.settingsEl;
    el.innerHTML = "";
    const map = this.c.map.get(room.settings.map);
    const mode = this.c.mode.get(room.settings.mode);
    const editable = this.host && room.phase === "lobby";
    const img = map ? h("img", { class: "lb-map-img", attrs: { alt: "", src: mapPreview(map, 360) } }) : h("span");
    if (!editable) {
      el.append(img,
        h("dl", { class: "lb-dl" },
          h("dt", { text: "Karte" }), h("dd", { text: map?.name || room.settings.map }),
          h("dt", { text: "Modus" }), h("dd", { text: mode ? `${mode.name} · ${mode.runden} Runden · ${mode.startKerne} Kerne je Spieler` : room.settings.mode }),
          h("dt", { text: "Beute" }), h("dd", { text: BEUTE_TEXT[room.settings.beute].name + ": " + BEUTE_TEXT[room.settings.beute].text })),
        h("p", { class: "lb-note", text: "Karte, Modus und Beute wählt der Host." }));
      return;
    }
    const send = (patch: Partial<RoomView["settings"]>) => this.hub.client?.msg({ t: "settings", settings: patch });
    const mapSel = h("select", { class: "lb-select", attrs: { "aria-label": "Karte" } }) as HTMLSelectElement;
    for (const m of this.c.maps) {
      if (!profile.isUnlocked("karte", m.id)) continue;
      const o = h("option", { attrs: { value: m.id }, text: `${m.name}` }) as HTMLOptionElement;
      if (m.id === room.settings.map) o.selected = true;
      mapSel.append(o);
    }
    mapSel.addEventListener("change", () => send({ map: mapSel.value }));
    const modeRow = h("div", { class: "lb-seg", attrs: { role: "radiogroup", "aria-label": "Modus" } });
    for (const m of this.c.modes) {
      const open = profile.isUnlocked("modus", m.id);
      const b = button("lb-segb" + (m.id === room.settings.mode ? " on" : ""), (open ? "" : icon("schloss")) + `<span>${m.name}</span>`, () => { if (open) send({ mode: m.id }); }, open ? `${m.name}: ${m.runden} Runden, ${m.startKerne} Kerne je Spieler` : `${m.name}: ab Level ${profile.unlockLevel("modus", m.id)}`);
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(m.id === room.settings.mode));
      if (!open) b.setAttribute("aria-disabled", "true");
      modeRow.append(b);
    }
    const beuteRow = h("div", { class: "lb-seg", attrs: { role: "radiogroup", "aria-label": "Beute" } });
    for (const k of ["verursacher", "geteilt"] as Beute[]) {
      const b = button("lb-segb" + (k === room.settings.beute ? " on" : ""), `<span>${BEUTE_TEXT[k].name}</span>`, () => send({ beute: k }), BEUTE_TEXT[k].text);
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(k === room.settings.beute));
      beuteRow.append(b);
    }
    el.append(img,
      h("label", { class: "lb-field" }, h("span", { text: "Karte" }), mapSel),
      h("div", { class: "lb-field" }, h("span", { text: "Modus" }), modeRow),
      h("div", { class: "lb-field" }, h("span", { text: "Beute" }), beuteRow, h("small", { text: BEUTE_TEXT[room.settings.beute].text })),
      h("p", { class: "lb-note", text: mode ? `${mode.runden} Runden · ${mode.leben} Leben · ${mode.startKerne} Start-Kerne je Spieler. Mehr Spieler bringen mehr Rostlinge.` : "" }));
  }

  private renderActions(room: RoomView): void {
    const el = this.actions;
    el.innerHTML = "";
    el.hidden = false;
    const others = room.players.filter((p) => !p.host && p.status === "da");
    const ready = others.filter((p) => p.ready).length;
    if (room.phase === "ende") {
      if (this.host) {
        el.append(
          button("big-btn primary", icon("neustart") + "<span>Nochmal</span>", () => this.hub.client?.msg({ t: "again" }), "Gleiche Karte, gleiche Gruppe"),
          button("big-btn", icon("zahnrad") + "<span>Einstellungen ändern</span>", () => this.hub.client?.msg({ t: "lobby" })));
      } else el.append(h("p", { class: "lb-wait", text: "Die Partie ist vorbei. Der Host wählt: Nochmal oder neue Einstellungen." }));
      return;
    }
    if (room.phase === "spiel") { el.append(h("p", { class: "lb-wait", text: "Die Partie läuft gerade …" })); return; }
    if (this.host) {
      const start = button("big-btn primary lb-start", icon("spielen") + "<span>Starten</span>", () => this.hub.client?.msg({ t: "begin" }), "Partie für alle starten");
      el.append(start, h("p", { class: "lb-wait", text: others.length ? `${ready} von ${others.length} Mitspielern bereit. Du kannst jederzeit starten.` : "Du kannst auch allein starten – oder teile den Code und warte auf Freunde." }));
      setTimeout(() => start.focus({ preventScroll: true }), 0);
    } else {
      const meP = room.players.find((p) => p.id === this.me);
      const on = !!meP?.ready;
      const b = button("big-btn" + (on ? " on" : " primary") + " lb-ready", icon("haken") + `<span>${on ? "Bereit!" : "Ich bin bereit"}</span>`, () => this.hub.client?.msg({ t: "ready", on: !on }));
      b.setAttribute("aria-pressed", String(on));
      el.append(b, h("p", { class: "lb-wait", text: "Warte, bis der Host startet." }));
    }
  }

  private async copyCode(): Promise<void> {
    const code = this.room?.code;
    if (!code) return;
    this.toast((await copyText(code)) ? `Code ${code} kopiert.` : `Der Code ist ${code}.`);
  }

  /** Web Share API, sonst den Link kopieren (12.1 Nr. 2). */
  private async share(): Promise<void> {
    const code = this.room?.code;
    if (!code) return;
    const url = inviteLink(code);
    const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
    if (typeof nav.share === "function") {
      try { await nav.share({ title: "Lianenwerk", text: `Komm in meinen Lianenwerk-Raum! Code: ${code}`, url }); return; }
      catch (err) { if ((err as Error).name === "AbortError") return; }
    }
    this.toast((await copyText(url)) ? "Einladungslink kopiert." : url);
  }

  private askKick(p: LobbyPlayer): void {
    this.confirm(`${p.name} entfernen?`, `${p.name} verlässt den Raum und kann nur mit dem Code wieder beitreten.`, "Entfernen", () => this.hub.client?.msg({ t: "kick", id: p.id }));
  }

  private askLeave(): void {
    if (this.modal) { this.closeModal(); return; }
    this.confirm("Raum verlassen?", this.host ? "Ein anderer Spieler wird Host. Du kannst mit dem Code wieder beitreten, solange keine Partie läuft." : "Du kannst mit dem Code wieder beitreten, solange keine Partie läuft.", "Verlassen", () => this.hub.leave());
  }

  private confirm(title: string, text: string, yes: string, act: () => void): void {
    this.closeModal();
    const card = h("div", { class: "card modal-card pop", attrs: { role: "dialog", "aria-modal": "true", "aria-label": title } },
      h("h2", { text: title }), h("p", { text }),
      h("div", { class: "modal-btns" },
        button("big-btn danger", icon("tuer") + `<span>${yes}</span>`, () => { this.closeModal(); act(); }),
        button("big-btn", icon("zurueck") + "<span>Zurück</span>", () => this.closeModal())));
    this.modal = h("div", { class: "modal" }, card);
    this.modal.addEventListener("click", (e) => { if (e.target === this.modal) this.closeModal(); });
    this.el.append(this.modal);
    (card.querySelector("button") as HTMLElement).focus();
  }

  private closeModal(): void { this.modal?.remove(); this.modal = null; }

  private toast(text: string): void {
    this.toastEl.textContent = text;
    this.toastEl.classList.remove("show"); void this.toastEl.offsetWidth; this.toastEl.classList.add("show");
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toastEl.classList.remove("show"), 2600);
  }

  dispose(): void {
    for (const f of this.off) f();
    clearTimeout(this.toastTimer);
    window.removeEventListener("keydown", this.onKey);
    this.el.remove();
  }
}

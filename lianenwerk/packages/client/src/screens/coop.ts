// Koop (12.1): „Zusammen spielen“ → Schnelles Spiel, Tagesaufgabe, Raum erstellen oder beitreten → Lobby → Partie → Statistik → Nochmal/Lobby/Hauptmenü.
// Der CoopHub hält die Verbindung über alle Bildschirme hinweg; die Bildschirme selbst schließen sie nie.
import type { Content } from "@sim/content";
import {
  FAIL_TEXT, MAX_PLAYERS, PING_WARN_MS, isRoomCode, normalizeCode,
  type Beute, type LobbyPlayer, type RoomSettings, type RoomView, type ServerMsg, type StartInfo,
} from "@sim/net/protocol";
import type { ModeDef } from "@sim/types";
import { CoopClient, hasWebSocket, type CoopStatus } from "../net/coopClient";
import { koopServerUrl } from "../appInfo";
import { GameSession, type SessionExit } from "../game/session";
import { mapPreview } from "../render/preview";
import { profile } from "../store/app";
import { lookOf, shapeSvg } from "../ui/coopBar";
import { button, fmtInt, h } from "../ui/dom";
import { icon } from "../ui/icons";
import { badge, blattband, fenster } from "../ui/komponenten";
import { DorfHinten, ecktaste, geld, img, kalender, medailleArt, modusBild, tastenbild, xpBonusText } from "../ui/kartenteile";
import { Codefeld, anwesend, bildnis, freundKurz, kopiere, teile } from "../ui/freundTeile";
import { freunde } from "../store/freundeApp";
import { rankaSvg } from "../ui/ranka";
import { BOSS_ARTEN, SPIELARTEN, TAG_SPIELER, affengeldFuer, artName, partieModus, spielart, startBananen, tagRest, tagesId, tagesLohn, type SpielartDef } from "@sim/spielarten";
import { TEXTS, fill } from "@sim/texts";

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
  /** Freunde-Seite; „Zurück“ führt wieder hierher. */
  freunde(): void;
}

const T = TEXTS.ui.koop;

const BEUTE_TEXT: Record<Beute, { name: string; text: string }> = {
  verursacher: { name: "Verursacher", text: TEXTS.ui.koop.verursacher },
  geteilt: { name: "Gleichmäßig geteilt", text: TEXTS.ui.koop.geteilt },
};

/** Türme, die dieser Spieler selbst freigeschaltet hat (12.2: jeder baut nur seine eigenen). */
function myTowers(c: Content): string[] { return [...c.towers.filter((t) => profile.isUnlocked(t.id)).map((t) => t.id), profile.held]; }

export function inviteLink(code: string): string { return `${location.origin}${location.pathname}?raum=${code}`; }

export class CoopHub {
  client: CoopClient | null = null;
  private off: (() => void)[] = [];
  private session: GameSession | null = null;
  private sessionSeed = -1;
  private screen: "start" | "lobby" | "spiel" = "start";
  private closed = false;
  /** Freund, der eine Einladung bekommt, sobald der Raum steht. */
  private laden: string | null = null;

  constructor(private d: CoopHubDeps) {}

  /** Einstieg; mit Code (Einladungslink) wird sofort beigetreten. */
  open(o: { code?: string; laden?: string } = {}): void {
    this.screen = "start";
    this.d.show(() => new CoopStart(this.d.app, this, o));
  }
  freunde(): void { this.d.freunde(); }

  /** Meldet den Freunden, wo dieses Gerät ist; ein Raum mit Platz ist für sie offen. */
  meldeOrt(): void {
    const r = this.client?.room, frei = this.screen === "lobby" && r?.phase === "lobby" && r.players.length < MAX_PLAYERS;
    freunde.wo(this.screen === "start" ? "menue" : "koop", frei ? r!.code : null);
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

  /** Karte und Regeln der Tagesaufgabe; der Server setzt sie noch einmal selbst. */
  private tagesraum(): RoomSettings { const a = spielart(tagesId(Date.now()))!; return { map: a.karte!, mode: a.stufe, beute: "verursacher", art: a.id }; }

  /** Schnelles Spiel oder „Mitspieler suchen“. Wartet niemand, entsteht ein offener Raum auf einer leichten freien Karte. */
  quick(wunsch: "egal" | "tag" | ModeDef["id"]): void {
    const c = this.d.content, karten = c.maps.filter((m) => profile.karteOffen(m.id) && m.schwierigkeit === "anfaenger");
    const map = (karten[Math.floor(Math.random() * karten.length)] ?? c.maps[0]).id;
    this.laden = null;
    this.ensure().quick(profile.value.name, myTowers(c), wunsch === "tag" ? this.tagesraum() : { map, mode: wunsch === "egal" ? "leicht" : wunsch, beute: "verursacher" }, wunsch === "egal");
  }

  create(o: { tag?: boolean; laden?: string } = {}): void {
    const c = this.d.content;
    this.laden = o.laden ?? null;
    if (o.tag) { this.ensure().create(profile.value.name, myTowers(c), this.tagesraum()); return; }
    const maps = c.maps.filter((m) => profile.karteOffen(m.id));
    const last = this.d.lastMap();
    const map = maps.find((m) => m.id === last)?.id || maps[0]?.id || c.maps[0].id;
    this.ensure().create(profile.value.name, myTowers(c), { map, mode: "leicht", beute: "verursacher" });
  }

  /** Warten abbrechen: Die nächste Wahl beginnt mit einer frischen Verbindung. */
  abbrechen(): void { this.client?.leave(); this.client = null; }

  join(code: string): void { this.laden = null; this.ensure().join(code, profile.value.name, myTowers(this.d.content)); }

  private onMsg(m: ServerMsg): void {
    if (this.closed) return;
    if (m.t === "welcome" && this.screen === "start") {
      this.showLobby();
      if (this.laden) freunde.einladen(this.laden, m.code);
      this.laden = null;
    } else if (m.t === "start") this.startGame(m.info);
    else if (m.t === "room") this.meldeOrt();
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
        mapId: info.mapId, modeId: info.modeId, artId: info.artId, seed: info.runSeed, playerName: profile.value.name, coop: { client: cc, info },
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
// Einstieg: links Schnelles Spiel, Raum erstellen, Raum beitreten und die Tagesaufgabe, rechts die Freunde, die gerade da sind
// ---------------------------------------------------------------------------

/** „noch 14 Std.“ bis Mitternacht (deutsche Zeit). */
function restText(): string { const s = tagRest(Date.now()); return s >= 3600 ? fill(T.tagStd, { n: Math.floor(s / 3600) }) : fill(T.tagMin, { n: Math.max(1, Math.ceil(s / 60)) }); }

class CoopStart {
  readonly el: HTMLElement;
  private hinten: DorfHinten;
  private statusEl: HTMLElement;
  private freundeEl = h("section", { class: "sz-feld sz-freunde" });
  private tagEl = h("article", { class: "sz-tag" });
  private oben: HTMLElement;
  private tag = "";
  private uhr: number;
  private off: (() => void)[] = [];
  private offFreunde: () => void;
  private busy = false;
  private onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !this.el.querySelector(".modal")) { e.preventDefault(); this.hub.leave(); } };

  constructor(parent: HTMLElement, private hub: CoopHub, o: { code?: string; laden?: string }) {
    const kachel = (cls: string, bild: string, wort: string, on: () => void) => button("co-kachel " + cls, `${img(modusBild(bild))}<b>${wort}</b>`, () => { if (!this.busy) on(); });
    this.statusEl = h("div", { class: "co-status", attrs: { role: "status", "aria-live": "polite", hidden: "" } });
    const freundeTaste = ecktaste("koop", "", () => this.hub.freunde(), TEXTS.ui.freunde.titel);
    this.oben = h("div", { class: "kw-koop" }, freundeTaste, h("b", { text: TEXTS.ui.freunde.titel, attrs: { "aria-hidden": "true" } }));
    this.el = h("div", { class: "karten-screen sozial-screen coop-screen" });
    this.hinten = new DorfHinten(this.el);
    this.el.append(this.hinten.el, ecktaste("zurueck", "oben-links", () => this.hub.leave(), TEXTS.ui.freunde.zurueck), this.oben,
      h("header", { class: "sz-kopf" }, blattband(T.titel, "band", "h1")),
      h("main", { class: "sz-seiten" },
        h("section", { class: "sz-feld sz-koop" }, h("h2", { text: T.kopfKoop }), ...(hasWebSocket() ? [
          h("div", { class: "sz-kacheln" }, kachel("co-schnell", "schnell", T.schnell, () => this.schnell()), kachel("co-erstellen", "erstellen", T.erstellen, () => this.los(() => this.hub.create())), kachel("co-beitreten", "beitreten", T.beitreten, () => this.beitreten())),
          this.tagEl] : [h("div", { class: "co-nows" }, h("h3", { text: T.keinWs }), h("p", { text: T.keinWsText }))])),
        this.freundeEl),
      h("p", { class: "fr-fuss", text: T.privat }), this.statusEl);
    parent.append(this.el);
    window.addEventListener("keydown", this.onKey);
    this.zeichneTag();
    this.zeichneFreunde();
    this.offFreunde = freunde.on(() => this.zeichneFreunde());
    this.uhr = window.setInterval(() => this.zeichneTag(), 20_000);
    const { code, laden } = o;
    if (code && isRoomCode(code)) setTimeout(() => this.los(() => this.hub.join(code), code), 0);
    else if (code) this.beitreten(code, FAIL_TEXT.code);
    else if (laden) setTimeout(() => this.los(() => this.hub.create({ laden })), 0);
    else setTimeout(() => this.el.querySelector<HTMLElement>(".co-schnell")?.focus({ preventScroll: true }), 0);
  }

  // ---------- Koop-Tagesaufgabe ----------

  private zeichneTag(): void {
    const id = tagesId(Date.now()), art = spielart(id)!, c = this.hub.content, map = c.map.get(art.karte!)!, mode = partieModus(c, art.stufe, id)!;
    const rest = this.tagEl.querySelector(".sz-rest b");
    if (this.tag === id && rest) { rest.textContent = restText(); return; }
    this.tag = id;
    const offen = profile.tagOffen(art.tag!), wieder = affengeldFuer(spielart(art.stufe)!, map.schwierigkeit, true);
    const suchen = button("big-btn primary co-tag-suchen", `<span>${T.tagSuchen}</span>`, () => this.los(() => this.hub.quick("tag")));
    const mit = button("big-btn co-tag-freunde", `<span>${T.tagFreunde}</span>`, () => this.los(() => this.hub.create({ tag: true })));
    this.tagEl.replaceChildren(
      h("div", { class: "sz-rest" }, h("span", { html: tastenbild("uhr") }), h("b", { text: restText() })),
      h("div", { class: "sz-tag-bild" }, h("img", { class: "sz-tag-karte", attrs: { src: mapPreview(map, 320), alt: "" } }), h("img", { class: "sz-tag-blatt", attrs: { src: kalender(art.tag!), alt: "" } })),
      h("div", { class: "sz-tag-text" }, h("small", { text: T.tagKopf }), h("h3", { text: art.motto! }), h("p", { text: art.text }),
        h("p", { class: "sz-tag-ort", text: fill(T.tagOrt, { karte: map.name, modus: c.mode.get(art.stufe)!.name, von: mode.startRunde ?? 1, bis: mode.runden }) }),
        h("p", { class: "sz-tag-lohn" + (offen ? "" : " da"), html: `${img(geld(offen))}<b></b>` })),
      h("div", { class: "sz-tag-tasten" }, suchen, mit));
    this.tagEl.querySelector(".sz-tag-lohn b")!.textContent = offen ? fill(T.tagLohn, { n: fmtInt(tagesLohn(map.schwierigkeit)) }) : `${T.tagErledigt}. ${fill(T.tagErledigtText, { n: fmtInt(wieder) })}`;
  }

  // ---------- Freunde ----------

  private zeichneFreunde(): void {
    const F = TEXTS.ui.freunde, n = freunde.wartet, alt = this.oben.querySelector(".badge");
    alt?.remove();
    if (n) this.oben.append(badge(String(n)));
    const wege = { beitreten: (raum: string) => this.los(() => this.hub.join(raum), raum), einladen: (code: string) => this.los(() => this.hub.create({ laden: code })) };
    const laden = freunde.einladungen.map((e) => h("div", { class: "fr-kurz laedt", attrs: { role: "listitem" } }, bildnis(e.bild), h("div", {}, h("b", { text: fill(T.raumVon, { name: e.name }) }), h("small", { text: this.hub.content.map.get(e.karte)?.name ?? "" })),
      button("fr-tat gruen", `<span>${F.beitreten}</span>`, () => { freunde.erledigt(e.von); wege.beitreten(e.raum); }, `${F.beitreten}: ${e.name}`)));
    const da = anwesend(), hat = !!freunde.liste.code;
    const leer = !hat ? F.keinCode : freunde.verbindung === "verbinden" ? F.verbinden : freunde.verbindung !== "an" ? F[freunde.verbindung] : F.niemand;
    this.freundeEl.replaceChildren(h("h2", { text: T.kopfFreunde }),
      laden.length + da.length ? h("div", { class: "sz-liste", attrs: { role: "list" } }, ...laden, ...da.map((f) => freundKurz(f, wege))) : h("p", { class: "fr-leer", text: leer }),
      button("big-btn co-freunde", `<span>${hat ? F.alle : F.codeHolen}</span>`, () => this.hub.freunde()));
  }

  // ---------- Fenster ----------

  /** „Schnelles Spiel“: Wunsch wählen, dann sucht der Server einen offenen Raum oder macht einen auf. */
  private schnell(): void {
    const c = this.hub.content;
    const wahl = (id: "egal" | ModeDef["id"], bild: string, wort: string, text: string) => button("co-wahl", `${img(bild)}<b>${wort}</b><small>${text}</small>`, () => { f.schliessen(); this.los(() => this.hub.quick(id)); });
    const f = fenster({ titel: T.schnellTitel, inhalt: [T.schnellText, h("div", { class: "co-wahlen" }, wahl("egal", modusBild("schnell"), T.egal, T.egalText), ...c.modes.map((m) => wahl(m.id, medailleArt(m.id), m.name, fill(T.modusText, { von: m.startRunde ?? 1, bis: m.runden }))))], tasten: [], cls: "co-fenster breit" });
    this.el.append(f.el);
    setTimeout(() => f.el.querySelector<HTMLElement>(".co-wahl")?.focus({ preventScroll: true }), 30);
  }

  /** „Raum beitreten“: Code mit sechs Zeichen eintippen oder einfügen. */
  private beitreten(vorher = "", fehler = ""): void {
    const sag = h("p", { class: "fr-sag fehler", text: fehler, attrs: { role: "status", ...(fehler ? {} : { hidden: "" }) } });
    const taste = button("big-btn primary co-los", `<span>${T.beitretenTaste}</span>`, () => los());
    const feld = new Codefeld({ laenge: 6, label: T.beitreten, sauber: normalizeCode, gueltig: isRoomCode, einfuegen: T.einfuegen, aendert: (ok) => { taste.disabled = !ok; }, enter: () => los(), einfuegenGeht: (ok) => { sag.hidden = ok; if (!ok) sag.textContent = FAIL_TEXT.code; } });
    const los = (): void => { if (!feld.ok) { sag.hidden = false; sag.textContent = FAIL_TEXT.code; return; } const code = feld.wert; f.schliessen(); this.los(() => this.hub.join(code), code); };
    const f = fenster({ titel: T.beitreten, inhalt: [T.beitretenText, feld.el, sag, taste], tasten: [], cls: "co-fenster" });
    this.el.append(f.el);
    if (vorher) feld.setze(vorher);
    setTimeout(() => feld.input.focus({ preventScroll: true }), 30);
  }

  // ---------- Verbinden ----------

  /** Startet einen Weg in einen Raum und zeigt unten, wie weit es ist. `code`: Bei einem Fehler geht das Fenster damit wieder auf. */
  private los(weg: () => void, code?: string): void {
    if (this.busy) return;
    this.setBusy(true);
    weg();
    for (const f of this.off) f();
    const cc = this.hub.client;
    if (!cc) return;
    this.off = [
      cc.onStatus((s) => this.onStatus(s)),
      cc.on((m) => { if (m.t !== "fail") return; this.setBusy(false); const text = m.text || FAIL_TEXT[m.grund]; if (code && m.grund !== "version") { this.statusEl.hidden = true; this.beitreten(code, text); } else this.say("error", text); }),
    ];
    this.onStatus(cc.status);
  }

  private setBusy(on: boolean): void { this.busy = on; this.el.classList.toggle("wartet", on); }

  private onStatus(s: CoopStatus): void {
    if (s.state === "wecken") this.say("wake", s.text, s.progress);
    else if (s.state === "verbinden") this.say("info", s.text);
    else if (s.state === "getrennt") this.say("info", s.text);
    else if (s.state === "beendet") { this.setBusy(false); this.say("error", s.text); }
    else if (s.state === "offen" && this.busy) this.say("info", "Verbunden. Einen Moment …");
  }

  private say(kind: "info" | "wake" | "error", text: string, progress?: number): void {
    const el = this.statusEl, da = el.classList.contains("wake") && !el.hidden ? el.querySelector(".boot-bar i") as HTMLElement | null : null;
    el.hidden = false;
    el.className = "co-status " + kind;
    if (kind === "wake") {
      const balken = da ?? h("i");
      if (!da) el.replaceChildren(h("div", { class: "co-ranka", html: rankaSvg() }), h("div", { class: "co-wake" }, h("p", { text }), h("div", { class: "boot-bar" }, balken)),
        button("fr-tat co-abbrechen", `<span>${T.abbrechen}</span>`, () => { this.hub.abbrechen(); this.setBusy(false); el.hidden = true; }));
      balken.style.width = Math.round((progress ?? 0) * 100) + "%";
      return;
    }
    el.replaceChildren(h("span", { html: icon(kind === "error" ? "achtung" : "signal") }), h("p", { text }), ...(kind === "error" ? [button("fr-tat", `<span>${T.abbrechen}</span>`, () => { el.hidden = true; })] : []));
    if (kind === "error") el.querySelector("button")!.querySelector("span")!.textContent = "Okay";
  }

  dispose(): void {
    for (const f of this.off) f();
    this.offFreunde();
    clearInterval(this.uhr);
    this.hinten.dispose();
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
  private fest = "";
  private toastEl: HTMLElement;
  private offenEl = h("div", { class: "lb-offen", attrs: { role: "status", hidden: "" } });
  private hinten: DorfHinten;
  private onKey = (e: KeyboardEvent) => { if (this.el.querySelector(".modal") && !this.modal) return; if (e.key === "Escape" && !(e.target as HTMLElement).closest("select")) { e.preventDefault(); this.askLeave(); } };
  /** Schließt das offene Bestätigungs-Fenster. */
  private modal: (() => void) | null = null;

  constructor(parent: HTMLElement, private c: Content, private hub: CoopHub) {
    const cc = hub.client!;
    this.codeEl = h("b", { class: "lb-code-txt" });
    this.players = h("div", { class: "lb-players", attrs: { role: "list", "aria-label": "Spieler im Raum" } });
    this.settingsEl = h("div", { class: "lb-settings" });
    this.actions = h("div", { class: "lb-actions" });
    this.statusEl = h("div", { class: "lb-status", attrs: { role: "status", "aria-live": "polite", hidden: "" } });
    this.toastEl = h("div", { class: "meldungen lb-meldung", attrs: { role: "status", "aria-live": "polite" } });
    const share = button("lb-btn", icon("teilen") + `<span>${T.linkTeilen}</span>`, () => void this.share(), "Einladungslink teilen");
    const laden = button("lb-btn lb-laden", tastenbild("freunde") + `<span>${T.einladen}</span>`, () => this.ladeFenster());
    this.el = h("div", { class: "karten-screen sozial-screen lobby-screen" });
    this.hinten = new DorfHinten(this.el);
    this.el.append(this.hinten.el, ecktaste("zurueck", "oben-links", () => this.askLeave(), "Raum verlassen"),
      h("div", { class: "lb-rolle" },
      h("header", { class: "sz-kopf" }, blattband(T.titel, "band", "h1"),
        h("div", { class: "lb-code" }, h("small", { text: T.code }), this.codeEl,
          h("div", { class: "lb-code-tasten" }, button("lb-btn", icon("kopieren") + `<span>${T.codeKopieren}</span>`, () => void this.copyCode(), "Code in die Zwischenablage kopieren"), share, laden)),
      ),
      this.offenEl,
      h("div", { class: "lb-body" },
        h("section", { class: "lb-col" }, h("h2", { text: T.spieler }), this.players),
        h("section", { class: "lb-col" }, h("h2", { text: T.partie }), this.settingsEl),
      ),
      this.statusEl,
      h("details", { class: "lb-rules" },
        h("summary", { text: "So funktioniert Koop" }),
        h("ul", {},
          h("li", { text: TEXTS.ui.koop.eigene }),
          h("li", { text: "Türme gehören dem, der sie baut (Ring in deiner Farbe). Mit „Mitspieler dürfen helfen“ dürfen andere dort aufrüsten." }),
          h("li", { text: "Nur der Host startet Runden und bestimmt Vorlauf, Pause und Auto-Start. Alle anderen zeigen mit „Bereit“, dass sie so weit sind." }),
          h("li", { text: TEXTS.ui.koop.mehrSpieler }),
          h("li", { text: "Verbindung weg? Deine Türme sind 2 Minuten geschützt, dann werden sie herrenlos und der Host kann sie übernehmen." }),
        ))),
      this.actions, this.toastEl);
    parent.append(this.el);
    this.off.push(freunde.on((e) => { if (e.art !== "geladen") return; const f = freunde.liste.freund(e.code); if (f) this.toast(fill(e.ok ? TEXTS.ui.freunde.geladenOk : TEXTS.ui.freunde.geladenNein, { name: f.name })); }),
      cc.on((m) => this.onMsg(m)), cc.onStatus((s) => this.onStatus(s)));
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
    this.renderOffen(room);
    this.renderPlayers(room);
    // Der Countdown kommt jede Sekunde: Die Einstellungen bleiben stehen, solange sich an ihnen nichts ändert
    const fest = JSON.stringify([room.settings, room.phase, room.players.length, this.host, room.offen]);
    if (fest !== this.fest) { this.fest = fest; this.renderSettings(room); }
    this.renderActions(room);
  }

  private tag(room: RoomView): SpielartDef | undefined { const a = spielart(room.settings.art ?? ""); return a?.tag ? a : undefined; }

  /** Offener Raum: Suche und Countdown; Tagesaufgabe: Motto und Belohnung. */
  private renderOffen(room: RoomView): void {
    const el = this.offenEl, art = this.tag(room), map = this.c.map.get(room.settings.map);
    el.hidden = !(room.offen || art) || room.phase !== "lobby";
    if (el.hidden) return;
    const allein = room.players.filter((p) => p.status === "da").length < 2;
    const text = room.offen ? (room.startIn !== undefined ? fill(T.offenStart, { n: room.startIn }) : T.offenSucht) : allein ? T.tagZuZweit : fill(T.tagLohn, { n: fmtInt(map ? tagesLohn(map.schwierigkeit) : 0) });
    el.replaceChildren(h("img", { attrs: { src: art ? kalender(art.tag!) : modusBild("schnell"), alt: "" } }),
      h("div", {}, h("b", { text: art ? `${T.tagKopf}: ${art.motto}` : T.offenTitel }), h("p", { text: art ? art.text : T.offenText })), h("strong", { class: room.startIn !== undefined ? "laeuft" : "", text }));
  }

  /** Wer von den Freunden gerade da ist, mit „Einladen“. */
  private ladeFenster(): void {
    const F = TEXTS.ui.freunde, liste = h("div", { class: "sz-liste", attrs: { role: "list" } });
    freunde.oeffnen();
    const male = (): void => {
      const l = anwesend().filter((x) => freunde.statusVon(x.code).raum !== this.room?.code);
      liste.replaceChildren(...(l.length ? l.map((x) => freundKurz(x, { beitreten: () => {}, einladen: (code) => { if (this.room) freunde.einladen(code, this.room.code); } }, true)) : [h("p", { class: "fr-leer", text: freunde.verbindung === "an" ? F.niemand : freunde.verbindung === "verbinden" ? F.verbinden : F[freunde.verbindung as "aus"] })]));
    };
    const ab = freunde.on(male), f = fenster({ titel: F.ladeTitel, inhalt: [F.ladeText, liste], tasten: [{ text: T.linkTeilen, icon: "teilen", art: "primary", on: () => { ab(); void this.share(); } }], cls: "co-fenster", zu: ab });
    male();
    this.off.push(ab);
    this.el.append(f.el);
  }

  private renderPlayers(room: RoomView): void {
    const list = this.players;
    list.innerHTML = "";
    const bySlot = new Map(room.players.map((p) => [p.slot, p]));
    for (let slot = 0; slot < MAX_PLAYERS; slot++) {
      const p = bySlot.get(slot);
      const look = lookOf(slot);
      if (!p) {
        list.append(h("div", { class: "lb-p empty", attrs: { role: "listitem" } }, h("span", { class: "lb-av", html: shapeSvg(look.form, "#DDE3EE") }), h("span", { class: "lb-pname", text: T.frei })));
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
    const art = room.settings.art ?? room.settings.mode, mode = partieModus(this.c, room.settings.mode, art);
    const lohn = map && spielart(art) ? affengeldFuer(spielart(art)!, map.schwierigkeit, true) : 0;
    const fix = !!room.offen || !!this.tag(room), editable = this.host && room.phase === "lobby" && !fix;
    const img = map ? h("img", { class: "lb-map-img", attrs: { alt: "", src: mapPreview(map, 360) } }) : h("span");
    if (!editable) {
      el.append(img,
        h("dl", { class: "lb-dl" },
          h("dt", { text: "Karte" }), h("dd", { text: map?.name || room.settings.map }),
          h("dt", { text: "Modus" }), h("dd", { text: mode ? fill(T.modusZeile, { modus: artName(this.c, mode.id, art), von: mode.startRunde ?? 1, bis: mode.runden, n: fmtInt(startBananen(mode, room.players.length)) }) + (xpBonusText(art) && ` · ${xpBonusText(art)}`) : room.settings.mode }),
          h("dt", { text: "Beute" }), h("dd", { text: BEUTE_TEXT[room.settings.beute].name + ": " + BEUTE_TEXT[room.settings.beute].text })),
        h("p", { class: "lb-note", text: this.tag(room) ? T.tagFest : room.offen ? T.offenText : T.gastHinweis }));
      return;
    }
    const send = (patch: Partial<RoomView["settings"]>) => this.hub.client?.msg({ t: "settings", settings: patch });
    const mapSel = h("select", { class: "lb-select", attrs: { "aria-label": "Karte" } }) as HTMLSelectElement;
    for (const m of this.c.maps) {
      if (!profile.karteOffen(m.id)) continue;
      const o = h("option", { attrs: { value: m.id }, text: `${m.name}` }) as HTMLOptionElement;
      if (m.id === room.settings.map) o.selected = true;
      mapSel.append(o);
    }
    mapSel.addEventListener("change", () => send({ map: mapSel.value }));
    const modeRow = h("div", { class: "lb-seg", attrs: { role: "radiogroup", "aria-label": "Modus" } });
    for (const m of this.c.modes) {
      const b = button("lb-segb" + (m.id === room.settings.mode ? " on" : ""), `<span>${m.name}</span>`, () => send({ mode: m.id, art: m.id }), fill(T.modusAria, { modus: m.name, runden: m.runden, n: m.startKerne }));
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(m.id === room.settings.mode));
      modeRow.append(b);
    }
    const artSel = h("select", { class: "lb-select", attrs: { "aria-label": T.art } }) as HTMLSelectElement;
    for (const a of SPIELARTEN) {
      if (a.stufe !== room.settings.mode || !a.medaille) continue;
      const o = h("option", { attrs: { value: a.id }, text: a.name }) as HTMLOptionElement;
      if (!profile.artOffenKoop(room.settings.map, a)) { o.disabled = true; o.text = `${a.name} (${fill(T.artZu, { modus: spielart(a.braucht!)!.name })})`; }
      if (a.id === art) o.selected = true;
      artSel.append(o);
    }
    // Boss-Kämpfe gehören zur Schwierigkeit Mittel
    const bosse = BOSS_ARTEN.filter((a) => a.stufe === room.settings.mode);
    if (bosse.length) artSel.append(h("optgroup", { attrs: { label: TEXTS.ui.karten.boss } }, ...bosse.map((a) => { const o = h("option", { attrs: { value: a.id }, text: a.name }) as HTMLOptionElement; o.selected = a.id === art; return o; })));
    artSel.addEventListener("change", () => send({ art: artSel.value }));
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
      h("label", { class: "lb-field" }, h("span", { text: T.art }), artSel, h("small", { text: spielart(art)?.text ?? "" })),
      h("div", { class: "lb-field" }, h("span", { text: "Beute" }), beuteRow, h("small", { text: BEUTE_TEXT[room.settings.beute].text })),
      h("p", { class: "lb-note", text: mode ? `${fill(T.lobbyNotiz, { von: mode.startRunde ?? 1, bis: mode.runden, leben: mode.leben, start: fmtInt(startBananen(mode, room.players.length)) })} ${lohn ? fill(T.lohn, { n: fmtInt(lohn) }) : ""}${xpBonusText(art) && ` ${xpBonusText(art)}.`}` : "" }));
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
      const start = button("big-btn primary lb-start", icon("spielen") + `<span>${T.losgehts}</span>`, () => this.hub.client?.msg({ t: "begin" }), "Partie für alle starten");
      const zuWenig = !!this.tag(room) && others.length + 1 < TAG_SPIELER;
      start.disabled = zuWenig;
      el.append(start, h("p", { class: "lb-wait", text: zuWenig ? T.tagZuZweit : others.length ? `${ready} von ${others.length} Mitspielern bereit. Du kannst jederzeit starten.` : "Du kannst auch allein starten – oder teile den Code und warte auf Freunde." }));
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
    this.toast((await kopiere(code)) ? `Code ${code} kopiert.` : `Der Code ist ${code}.`);
  }

  /** Web Share API, sonst den Link kopieren (12.1 Nr. 2). */
  private async share(): Promise<void> {
    const code = this.room?.code;
    if (!code) return;
    const url = inviteLink(code);
    const r = await teile(`Komm in meinen Lianenwerk-Raum! Code: ${code}`, url);
    if (r !== "geteilt") this.toast(r ? "Einladungslink kopiert." : url);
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
    const f = fenster({ titel: title, farbe: "grau", inhalt: [text], tasten: [{ text: "Zurück", icon: "zurueck", on: () => { this.modal = null; } }, { text: yes, icon: "tuer", art: "danger", on: () => { this.modal = null; act(); } }], zu: () => { this.modal = null; } });
    this.modal = f.schliessen;
    this.el.append(f.el);
  }

  private closeModal(): void { this.modal?.(); this.modal = null; }

  private toast(text: string): void {
    const el = h("div", { class: "toast", text });
    el.addEventListener("click", () => el.remove());
    this.toastEl.replaceChildren(el);
    setTimeout(() => el.classList.add("weg"), 2500);
    setTimeout(() => el.remove(), 2700);
  }

  dispose(): void {
    for (const f of this.off) f();
    this.hinten.dispose();
    window.removeEventListener("keydown", this.onKey);
    this.el.remove();
  }
}

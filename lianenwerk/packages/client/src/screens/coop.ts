// Koop (12.1): „Zusammen spielen“ → Schnelles Spiel, Tagesaufgabe, Raum erstellen oder beitreten → Lobby → Partie → Statistik → Nochmal/Lobby/Hauptmenü.
// Der CoopHub hält die Verbindung über alle Bildschirme hinweg; die Bildschirme selbst schließen sie nie.
import type { Content } from "@sim/content";
import { FAIL_TEXT, isRoomCode, normalizeCode, type RoomSettings, type ServerMsg, type StartInfo } from "@sim/net/protocol";
import { CoopClient, hasWebSocket, type Ausweis } from "../net/coopClient";
import { koopServerUrl } from "../appInfo";
import { GameSession, type SessionExit } from "../game/session";
import { mapPreview } from "../render/preview";
import { profile } from "../store/app";
import { button, fmtInt, h } from "../ui/dom";
import { badge, blattband, fenster } from "../ui/komponenten";
import { DorfHinten, ecktaste, geld, img, kalender, modusBild, tastenbild } from "../ui/kartenteile";
import { Codefeld, anwesend, bildnis, freundKurz } from "../ui/freundTeile";
import { Verbinder } from "../ui/verbinden";
import { freunde } from "../store/freundeApp";
import { LobbyScreen } from "./lobby";
import { MapSelect } from "./mapSelect";
import { SchnellScreen } from "./schnellesSpiel";
import { SCHNELL, affengeldFuer, partieModus, spielart, tagRest, tagesId, tagesLohn, type SchnellWahl } from "@sim/spielarten";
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
  /** Heldenseite; `zurueck` führt wieder hierher. */
  held(zurueck: () => void): void;
}

const T = TEXTS.ui.koop;

/** Türme, die dieser Spieler selbst freigeschaltet hat (12.2: jeder baut nur seine eigenen). */
function myTowers(c: Content): string[] { return [...c.towers.filter((t) => profile.isUnlocked(t.id)).map((t) => t.id), profile.held]; }
/** Womit dieses Gerät in einen Raum kommt: Name, eigene Affen und was die anderen in der Lobby sehen. */
function ausweis(c: Content): Ausweis { const { name, bild, stufe, medaillen, siege } = freunde.karte(), karte = { bild, stufe, medaillen, siege }; return { name, towers: myTowers(c), wissen: profile.aktivesWissen, kraefte: profile.value.kraefte, karte }; }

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
  open(o: { code?: string; laden?: string; seite?: "schnell" } = {}): void {
    this.screen = "start";
    if (o.seite === "schnell") { this.schnell(); return; }
    this.d.show(() => new CoopStart(this.d.app, this, o));
  }
  freunde(): void { this.d.freunde(); }

  /** Meldet den Freunden, wo dieses Gerät ist; ein Raum mit Platz ist für sie offen. */
  meldeOrt(): void {
    const r = this.client?.room, frei = this.screen === "lobby" && r?.phase === "lobby" && r.players.length < r.plaetze;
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

  schnell(): void { this.d.show(() => new SchnellScreen(this.d.app, this.d.content, this)); }

  /** Schnelles Spiel oder „Mitspieler suchen“. Wartet niemand, entsteht ein öffentlicher Raum, der zum Wunsch passt. */
  quick(wunsch: SchnellWahl | "tag"): void {
    const c = this.d.content, stufe = wunsch === "lang" ? "schwer" : wunsch === "mittel" ? "mittel" : "leicht";
    // Lieber eine Karte, die man schon hat, und beim mittellangen Spiel eine mittlere
    const passt = c.maps.filter((m) => (wunsch === "mittel" || wunsch === "lang" ? SCHNELL[wunsch].karten.includes(m.schwierigkeit) : m.schwierigkeit === "anfaenger"));
    const eigene = passt.filter((m) => profile.karteOffen(m.id)), mitte = eigene.filter((m) => m.schwierigkeit === "mittel");
    const wahl = wunsch === "mittel" && mitte.length ? mitte : eigene.length ? eigene : passt;
    this.laden = null;
    this.ensure().quick(ausweis(c), wunsch === "tag" ? this.tagesraum() : { map: wahl[Math.floor(Math.random() * wahl.length)].id, mode: stufe, beute: "verursacher" }, wunsch);
  }

  create(o: { tag?: boolean; laden?: string } = {}): void {
    const c = this.d.content;
    this.laden = o.laden ?? null;
    if (o.tag) { this.ensure().create(ausweis(c), this.tagesraum()); return; }
    const maps = c.maps.filter((m) => profile.karteOffen(m.id));
    const last = this.d.lastMap();
    const map = maps.find((m) => m.id === last)?.id || maps[0]?.id || c.maps[0].id;
    this.ensure().create(ausweis(c), { map, mode: "leicht", beute: "verursacher" });
  }

  /** Warten abbrechen: Die nächste Wahl beginnt mit einer frischen Verbindung. */
  abbrechen(): void { this.client?.leave(); this.client = null; }

  join(code: string): void { this.laden = null; this.ensure().join(code, ausweis(this.d.content)); }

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

  /** Von der Lobby zur Heldenseite und zurück; der Raum bleibt bestehen und erfährt, wer jetzt mitkommt. */
  held(): void {
    this.d.held(() => {
      const { name: _, ...ich } = ausweis(this.d.content);
      this.client?.msg({ t: "ich", ...ich });
      this.showLobby();
    });
  }

  /** Host sucht eine andere Karte aus. */
  karte(): void {
    const jetzt = this.client?.room?.settings.map ?? null;
    this.d.show(() => new MapSelect(this.d.app, this.d.content, { karte: (id) => { if (id !== jetzt) this.client?.msg({ t: "settings", settings: { map: id } }); this.showLobby(); }, zurueck: () => this.showLobby() }, jetzt));
  }

  /** Zurück zur Koop-Seite. */
  zurueck(): void { this.open(); }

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
  private weg: Verbinder;
  private freundeEl = h("section", { class: "sz-feld sz-freunde" });
  private tagEl = h("article", { class: "sz-tag" });
  private oben: HTMLElement;
  private tag = "";
  private uhr: number;
  private offFreunde: () => void;
  private onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !this.el.querySelector(".modal")) { e.preventDefault(); this.hub.leave(); } };

  constructor(parent: HTMLElement, private hub: CoopHub, o: { code?: string; laden?: string }) {
    const kachel = (cls: string, bild: string, wort: string, on: () => void) => button("co-kachel " + cls, `${img(modusBild(bild))}<b>${wort}</b>`, () => { if (!this.weg.busy) on(); });
    this.weg = new Verbinder(() => this.el, hub, (code, text) => this.beitreten(code, text));
    const freundeTaste = ecktaste("koop", "", () => this.hub.freunde(), TEXTS.ui.freunde.titel);
    this.oben = h("div", { class: "kw-koop" }, freundeTaste, h("b", { text: TEXTS.ui.freunde.titel, attrs: { "aria-hidden": "true" } }));
    this.el = h("div", { class: "karten-screen sozial-screen coop-screen" });
    this.hinten = new DorfHinten(this.el);
    this.el.append(this.hinten.el, ecktaste("zurueck", "oben-links", () => this.hub.leave(), TEXTS.ui.freunde.zurueck), this.oben,
      h("header", { class: "sz-kopf" }, blattband(T.titel, "band", "h1")),
      h("main", { class: "sz-seiten" },
        h("section", { class: "sz-feld sz-koop" }, h("h2", { text: T.kopfKoop }), ...(hasWebSocket() ? [
          h("div", { class: "sz-kacheln" }, kachel("co-schnell", "schnell", T.schnell, () => this.hub.schnell()), kachel("co-erstellen", "erstellen", T.erstellen, () => this.los(() => this.hub.create())), kachel("co-beitreten", "beitreten", T.beitreten, () => this.beitreten())),
          this.tagEl] : [h("div", { class: "co-nows" }, h("h3", { text: T.keinWs }), h("p", { text: T.keinWsText }))])),
        this.freundeEl),
      h("p", { class: "fr-fuss", text: T.privat }), this.weg.el);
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
      h("div", { class: "sz-tag-text" }, h("small", { text: T.tagKopf }), h("h3", { text: art.motto! }), h("p", { text: art.text + (profile.fehltFuer(c.towers, mode) ? " " + T.tagKeinAffe : "") }),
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

  /** Startet einen Weg in einen Raum. `code`: Bei einem Fehler geht das Fenster damit wieder auf. */
  private los(weg: () => void, code?: string): void { this.weg.los(weg, code); }

  dispose(): void {
    this.weg.dispose();
    this.offFreunde();
    clearInterval(this.uhr);
    this.hinten.dispose();
    window.removeEventListener("keydown", this.onKey);
    this.el.remove();
  }
}

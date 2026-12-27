// Koop-Lobby (12.1): oben die Holztafel mit Band, Karte samt Baubereichen, Einstellungen, Code und Belohnungen, darunter die vier Plätze,
// unten „Öffentlich“ und „Bereit!“. Sind alle bereit, startet die Partie von selbst.
import { bereichMitte, grenzen, teilungFuer, teilungenFuer, type Teilung } from "@sim/bereiche";
import type { Content } from "@sim/content";
import { FIELD_H, FIELD_W } from "@sim/map";
import { MAX_PLAYERS, MIN_PLAYERS, PING_WARN_MS, type Beute, type LobbyPlayer, type RoomSettings, type RoomView, type ServerMsg } from "@sim/net/protocol";
import { matchXp } from "@sim/progression";
import { BOSS_ARTEN, BOSS_RUNDEN, SPIELARTEN, affengeldFuer, artName, bossArtId, bossLohn, partieModus, spielart, startBananen, tagesLohn, xpFaktor, type SpielartDef } from "@sim/spielarten";
import { TEXTS, fill } from "@sim/texts";
import type { CoopClient, CoopStatus } from "../net/coopClient";
import { mapPreview } from "../render/preview";
import { profile } from "../store/app";
import { freunde } from "../store/freundeApp";
import { auswahl, listeZu, type Eintrag } from "../ui/auswahl";
import { lookOf } from "../ui/coopBar";
import { button, fmtInt, h } from "../ui/dom";
import { anwesend, bildnis, freundKurz, kopiere, teile } from "../ui/freundTeile";
import { icon } from "../ui/icons";
import { DorfHinten, ecktaste, geld, heldTaste, img, kalender, medailleArt, tastenbild, xpBonusText } from "../ui/kartenteile";
import { fenster, levelStern } from "../ui/komponenten";
import { previewWidth } from "./mapSelect";

const T = TEXTS.ui.koop, L = TEXTS.ui.lobby;
export function inviteLink(code: string): string { return `${location.origin}${location.pathname}?raum=${code}`; }

export interface LobbyWege {
  client: CoopClient | null;
  leave(): void;
  /** Heldenseite und Kartenwahl; danach geht es hierher zurück, der Raum bleibt bestehen. */
  held(): void;
  karte(): void;
}

/** Bleibt für die Sitzung: Code mit dem Auge verdeckt. */
let verdeckt = false;

/** Kreis mit vier Farben und einem A: Alle dürfen überall bauen. */
const ALLE = `<svg class="lb-alle" viewBox="-50 -50 100 100" aria-hidden="true"><circle r="47" fill="#fff"/>${[["#F2452B", "M0 0V-41A41 41 0 0 0 -41 0Z"], ["#2B84F5", "M0 0V-41A41 41 0 0 1 41 0Z"], ["#27B824", "M0 0V41A41 41 0 0 0 41 0Z"], ["#FFC91F", "M0 0V41A41 41 0 0 1 -41 0Z"]].map(([f, d]) => `<path d="${d}" fill="${f}"/>`).join("")}<circle r="47" fill="none" stroke="#2B2D42" stroke-width="5"/><path d="M-20 24L-3 -27H3L20 24M-12 8H12" fill="none" stroke="#2C1407" stroke-width="19" stroke-linejoin="round"/><path d="M-20 24L-3 -27H3L20 24M-12 8H12" fill="none" stroke="#fff" stroke-width="10" stroke-linejoin="round"/></svg>`;

/** Trennlinien auf dem Kartenbild und die Nummer des Spielers in jedem Teil. */
function linien(t: Teilung, slots: number[]): string {
  const n = slots.length, echt = teilungFuer(t, n);
  if (echt === "ganz") return ALLE;
  const strich = (farbe: string, w: number) => grenzen(echt, n).map(([a, b, c, d]) => `<path d="M${a} ${b}L${c} ${d}" stroke="${farbe}" stroke-width="${w}" stroke-linecap="square"/>`).join("");
  return `<svg class="lb-linien" viewBox="0 0 ${FIELD_W} ${FIELD_H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${strich("rgba(20,30,20,.55)", 0.74)}${strich("#fff", 0.42)}${slots.map((s, i) => {
    const [x, y] = bereichMitte(echt, n, i);
    return `<g transform="translate(${x} ${y})"><circle r="1.75" fill="${lookOf(s).farbe}" stroke="#fff" stroke-width=".3"/><text y=".7" text-anchor="middle" class="lb-nr">P${s + 1}</text></g>`;
  }).join("")}</svg>`;
}

export class LobbyScreen {
  readonly el: HTMLElement;
  private hinten: DorfHinten;
  private band = h("div", { class: "lb-band" });
  private karteEl = h("div", { class: "lb-karte" });
  private felder = h("div", { class: "lb-felder" });
  private plaetzeEl = h("div", { class: "lb-plaetze", attrs: { role: "list", "aria-label": L.spieler } });
  private lage = h("p", { class: "lb-lage", attrs: { role: "status", "aria-live": "polite" } });
  private tasten = h("div", { class: "lb-tasten" });
  private netz = h("div", { class: "lb-netz", attrs: { role: "alert", hidden: "" } });
  private meldung = h("div", { class: "meldungen lb-meldung", attrs: { role: "status", "aria-live": "polite" } });
  private off: (() => void)[] = [];
  private keys: Record<string, string> = {};
  /** Schon gewählt, aber vom Server noch nicht bestätigt. */
  private teilung: Teilung | null = null;
  private modal: (() => void) | null = null;
  private onKey = (e: KeyboardEvent) => { if (e.key !== "Escape" || (this.el.querySelector(".modal") && !this.modal)) return; e.preventDefault(); this.askLeave(); };

  constructor(parent: HTMLElement, private c: Content, private hub: LobbyWege) {
    const cc = hub.client!;
    this.el = h("div", { class: "karten-screen sozial-screen lobby-screen" });
    this.hinten = new DorfHinten(this.el);
    this.el.append(this.hinten.el, ecktaste("zurueck", "oben-links", () => this.askLeave(), L.verlassen), ecktaste("info", "oben-rechts lb-regeln", () => this.regeln(), L.regeln),
      h("main", { class: "lb-mitte" }, h("section", { class: "lb-tafel", attrs: { "aria-label": L.partie } }, this.band, this.karteEl, this.felder), this.plaetzeEl),
      h("footer", { class: "lb-fuss" }, this.netz, this.lage, this.tasten),
      h("div", { class: "kw-links lb-held" }, heldTaste(() => hub.held())), this.meldung);
    parent.append(this.el);
    this.off.push(freunde.on((e) => { if (e.art !== "geladen") return; const f = freunde.liste.freund(e.code); if (f) this.sag(fill(e.ok ? TEXTS.ui.freunde.geladenOk : TEXTS.ui.freunde.geladenNein, { name: f.name })); }),
      cc.on((m) => this.onMsg(m)), cc.onStatus((s) => this.onStatus(s)));
    window.addEventListener("keydown", this.onKey);
    this.render();
    this.onStatus(cc.status);
  }

  private get room(): RoomView | null { return this.hub.client?.room ?? null; }
  private get me(): string { return this.hub.client?.id ?? ""; }
  private get host(): boolean { return !!this.hub.client?.isHost; }
  private msg(m: Parameters<CoopClient["msg"]>[0]): void { this.hub.client?.msg(m); }
  private setze(settings: Partial<RoomSettings>): void { this.msg({ t: "settings", settings }); }

  private onMsg(m: ServerMsg): void {
    if (m.t === "room") { this.teilung = null; this.render(); } else if (m.t === "notice") this.sag(m.text);
  }

  private onStatus(s: CoopStatus): void {
    const el = this.netz, aus = s.state === "beendet";
    el.hidden = s.state === "offen" || s.state === "aus";
    this.el.classList.toggle("ohne-netz", !el.hidden);
    if (el.hidden) return;
    el.className = "lb-netz" + (aus ? " error" : "");
    el.replaceChildren(aus ? h("span", { html: icon("achtung") }) : h("i", { class: "lb-dreht" }), h("p", { text: s.text }), ...(aus ? [button("big-btn", `<span>${L.hauptmenue}</span>`, () => this.hub.leave())] : []));
  }

  /** Zeichnet nur die Teile neu, an denen sich etwas geändert hat; der Fokus bleibt auf derselben Taste. */
  private teil(name: string, key: unknown, el: HTMLElement, bau: () => (HTMLElement | null)[]): void {
    const k = JSON.stringify(key);
    if (this.keys[name] === k) return;
    this.keys[name] = k;
    const f = el.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.f : undefined;
    if (el === this.felder || el === this.band) listeZu();
    el.replaceChildren(...bau().filter((x): x is HTMLElement => !!x));
    if (f) el.querySelector<HTMLElement>(`[data-f="${f}"]`)?.focus({ preventScroll: true });
  }

  private render(): void {
    const r = this.room;
    if (!r) return;
    const s = r.settings, slots = r.players.map((p) => p.slot), frei = this.host && r.phase === "lobby", art = spielart(s.art ?? s.mode) ?? spielart(s.mode)!;
    this.el.classList.toggle("oeffentlich", !!r.offen);
    this.teil("band", [art.id, frei, r.offen], this.band, () => [this.bandTeil(r, art, frei)]);
    this.teil("karte", [s.map, s.teilung, this.teilung, slots, frei], this.karteEl, () => this.karteTeile(r, art, frei));
    this.teil("felder", [s, frei, slots.length, r.code, verdeckt], this.felder, () => this.felderTeile(r, art, frei));
    this.teil("plaetze", [r.players.map((p) => ({ ...p, ping: p.ping >= PING_WARN_MS })), r.plaetze, r.offen, r.phase, this.me, this.host], this.plaetzeEl, () => this.plaetze(r));
    this.teil("tasten", [r.phase, r.offen, this.host, r.players.map((p) => [p.id, p.ready, p.status])], this.tasten, () => this.tastenTeile(r));
    const text = this.lageText(r);
    if (this.lage.textContent !== text) this.lage.textContent = text;
    this.lage.classList.toggle("laeuft", r.startIn !== undefined);
  }

  // ---------- Holztafel ----------

  /** Grünes Band: welche Art von Partie. Solange der Raum privat ist, wechselt der Host hier zum Boss-Kampf. */
  private bandTeil(r: RoomView, a: SpielartDef, frei: boolean): HTMLElement {
    const boss = !!a.regeln?.boss, wert = a.tag ? "tag" : boss ? "boss" : "standard";
    const el = auswahl({
      label: L.artDerPartie, cls: "lb-bandfeld", wert, ziel: () => this.el,
      eintraege: a.tag ? [{ id: "tag", name: T.tagKopf }] : [{ id: "standard", name: L.standard }, { id: "boss", name: TEXTS.ui.karten.boss }],
      waehlt: frei && !a.tag && !r.offen ? (id) => this.setze(id === "boss" ? { mode: "mittel", art: BOSS_ARTEN[0].id } : { mode: "leicht", art: "leicht" }) : undefined,
    });
    el.dataset.f = "band";
    if (el.tagName !== "BUTTON") { el.setAttribute("role", "heading"); el.setAttribute("aria-level", "1"); el.removeAttribute("aria-label"); }
    return el;
  }

  private karteTeile(r: RoomView, a: SpielartDef, frei: boolean): HTMLElement[] {
    const map = this.c.map.get(r.settings.map)!, da = profile.value.koopSiegel[map.id] ?? [], n = Math.max(MIN_PLAYERS, r.players.length);
    const slots = r.players.map((p) => p.slot);
    for (let s = 0; slots.length < n; s++) if (!slots.includes(s)) slots.push(s);
    slots.sort((x, y) => x - y);
    const jetzt = teilungFuer(this.teilung ?? r.settings.teilung, n), arten = teilungenFuer(n), waehlbar = frei && !a.tag;
    const medaillen = ["leicht", "mittel", "schwer", "unplatzbar"].map((id) => (da.includes(id) ? img(medailleArt(id)) : "<i></i>")).join("");
    const innen = `<img class="lb-foto" src="${mapPreview(map, previewWidth())}" alt="" draggable="false">${linien(jetzt, slots)}<span class="lb-orden" aria-hidden="true">${medaillen}</span>`;
    const bild = waehlbar ? button("lb-bild", innen, () => this.hub.karte(), `${L.karteWaehlen}: ${map.name}`) : h("div", { class: "lb-bild", html: innen, attrs: { role: "img", "aria-label": map.name } });
    bild.dataset.f = "karte";
    if (waehlbar) bild.append(h("span", { class: "lb-plus", html: tastenbild("plus"), attrs: { "aria-hidden": "true" } }));
    bild.append(h("b", { class: "lb-ort", text: map.name }));
    const weiter = (d: 1 | -1) => { const t = arten[(arten.indexOf(jetzt) + d + arten.length) % arten.length]; this.teilung = t; this.setze({ teilung: t }); this.render(); };
    const pfeil = (d: 1 | -1) => { const b = button("kw-pfeil " + (d < 0 ? "links" : "rechts"), tastenbild("blaettern"), () => weiter(d), d < 0 ? L.teilungZurueck : L.teilungWeiter); b.dataset.f = "pfeil" + d; return b; };
    return [bild, h("div", { class: "lb-teilung", attrs: { role: "group", "aria-label": L.teilungTitel } }, frei ? pfeil(-1) : null, h("b", { text: L.teilung[jetzt], attrs: { "aria-live": "polite" } }), frei ? pfeil(1) : null)];
  }

  private felderTeile(r: RoomView, a: SpielartDef, frei: boolean): HTMLElement[] {
    const s = r.settings, boss = a.regeln?.boss;
    const feld = (wort: string, f: string, wert: string, eintraege: Eintrag[], waehlt: (id: string) => void) => {
      const el = auswahl({ label: wort, wert, eintraege, ziel: () => this.el, waehlt: frei ? waehlt : undefined, gesperrt: (e) => this.sag(`${e.name}: ${e.zu}.`) });
      el.dataset.f = f;
      return h("div", { class: "lb-feld" }, h("b", { text: wort + ":", attrs: { "aria-hidden": "true" } }), el);
    };
    const oben = a.tag ? [h("div", { class: "lb-tag" }, h("img", { attrs: { src: kalender(a.tag), alt: "" } }), h("div", {}, h("b", { text: a.motto ?? a.name }), h("p", { text: a.text })))]
      : boss ? [feld(L.boss, "stufe", boss.id, this.c.bosses.map((b) => ({ id: b.id, name: b.name })), (id) => this.setze({ art: bossArtId(id, boss.elite) })),
        feld(L.kampf, "art", boss.elite ? "elite" : "normal", [{ id: "normal", name: TEXTS.ui.karten.bossNormal }, { id: "elite", name: TEXTS.ui.karten.bossElite }], (id) => this.setze({ art: bossArtId(boss.id, id === "elite") }))]
        : [feld(L.schwierigkeit, "stufe", s.mode, this.c.modes.map((m) => ({ id: m.id, name: m.name })), (id) => this.setze({ mode: id, art: id })),
          feld(L.spielmodus, "art", a.id, SPIELARTEN.filter((x) => x.stufe === s.mode && x.medaille).map((x) => ({ id: x.id, name: x.name, ...(profile.artOffenKoop(s.map, x) ? {} : { zu: fill(T.artZu, { modus: spielart(x.braucht!)!.name }) }) })), (id) => this.setze({ art: id }))];
    const auge = button("lb-auge", tastenbild(verdeckt ? "augezu" : "auge"), () => { verdeckt = !verdeckt; this.render(); }, verdeckt ? L.codeZeigen : L.codeVerbergen);
    auge.dataset.f = "auge";
    const code = button("lb-code", `<b class="lb-code-txt">${verdeckt ? "••••••" : r.code}</b>`, () => void this.copyCode(), verdeckt ? L.codeKopieren : `${L.codeKopieren}: ${r.code}`);
    code.dataset.f = "code";
    const teilen = button("lb-teilen", tastenbild("teilen"), () => void this.share(), L.linkTeilen);
    teilen.dataset.f = "teilen";
    return [...oben, h("div", { class: "lb-unten" },
      h("div", { class: "lb-codefeld" }, h("small", { text: L.codeKopieren, attrs: { "aria-hidden": "true" } }), h("div", {}, auge, code, teilen)),
      this.lohn(r, a))];
  }

  /** Was ein Sieg dem Betrachter bringt: XP und Affengeld. */
  private lohn(r: RoomView, a: SpielartDef): HTMLElement {
    const stufe = this.c.map.get(r.settings.map)!.schwierigkeit, boss = a.regeln?.boss, bonus = xpBonusText(a.id);
    const xp = boss ? 0 : matchXp(profile.pr, { runden: a.runden[1] - a.runden[0] + 1, sieg: true, modus: r.settings.mode as "leicht", kartenSchwierigkeit: stufe, spieler: Math.max(MIN_PLAYERS, r.players.length), artFaktor: xpFaktor(a.id) }).gesamt;
    const n = boss ? `${bossLohn(boss.elite, 1)}–${bossLohn(boss.elite, BOSS_RUNDEN.length)}` : fmtInt(a.tag && profile.tagOffen(a.tag) ? tagesLohn(stufe) : affengeldFuer(a.tag ? spielart(a.stufe)! : a, stufe, true));
    return h("div", { class: "lb-lohn", attrs: { role: "group", "aria-label": fill(boss ? L.lohnBossAria : L.lohnAria, { xp: fmtInt(xp), n }) } }, h("small", { text: L.belohnungen, attrs: { "aria-hidden": "true" } }),
      h("div", { attrs: { "aria-hidden": "true" } }, bonus && (boss || !xp) ? h("em", { text: bonus }) : null, xp ? h("span", { html: icon("stern") + `<b>${fmtInt(xp)}</b>` }) : null, h("span", { html: img(geld(false)) + `<b>${n}</b>` })),
      bonus && xp ? h("em", { text: bonus }) : null);
  }

  // ---------- Plätze ----------

  private plaetze(r: RoomView): HTMLElement[] {
    const wer = new Map(r.players.map((p) => [p.slot, p])), aus: HTMLElement[] = [];
    let offen = r.plaetze - r.players.length;
    const letzter = [3, 2, 1, 0].filter((s) => !wer.has(s))[MAX_PLAYERS - r.plaetze], darf = this.host && r.phase === "lobby";
    let ersterZu = true;
    for (let s = 0; s < MAX_PLAYERS; s++) {
      const p = wer.get(s);
      if (p) { aus.push(this.spieler(p, r)); continue; }
      const nr = h("span", { class: "lb-p-nr", text: `P${s + 1}`, attrs: { "aria-hidden": "true" } }), stil = { "--pc": lookOf(s).farbe };
      if (offen-- > 0) {
        const laden = button("lb-dazu", tastenbild("freunde"), () => this.ladeFenster(), L.freundEinladen), zu = darf && s === letzter && r.plaetze > MIN_PLAYERS && r.plaetze > r.players.length;
        laden.dataset.f = "laden" + s;
        const taste = zu ? button("lb-platz", `<span>${L.slotSchliessen}</span>`, () => this.msg({ t: "plaetze", n: r.plaetze - 1 })) : null;
        if (taste) taste.dataset.f = "platz";
        aus.push(h("div", { class: "lb-p empty", attrs: { role: "listitem" }, style: stil }, nr, laden, h("i", { class: "lb-dreht" }), h("span", { class: "lb-warte", text: r.offen ? L.suche : L.warte }), taste));
      } else {
        const taste = darf && ersterZu ? button("lb-platz", `<span>${L.slotOeffnen}</span>`, () => this.msg({ t: "plaetze", n: r.plaetze + 1 })) : null;
        if (taste) taste.dataset.f = "platz";
        ersterZu = false;
        aus.push(h("div", { class: "lb-p empty geschlossen", attrs: { role: "listitem" }, style: stil }, nr, h("span", { class: "lb-warte", text: L.slotZu }), taste));
      }
    }
    return aus;
  }

  private spieler(p: LobbyPlayer, r: RoomView): HTMLElement {
    const ich = p.id === this.me, weg = p.status !== "da", k = p.karte, info = button("lb-info", tastenbild("info"), () => this.spielerFenster(p.id), fill(L.ueber, { name: p.name }));
    info.dataset.f = "info" + p.id;
    const zustand = p.status === "getrennt" ? h("span", { class: "lb-zustand weg", text: p.hold !== undefined ? fill(L.getrennt, { n: p.hold }) : L.weg }) : weg ? h("span", { class: "lb-zustand weg", text: L.weg })
      : p.ready && r.phase === "lobby" ? h("span", { class: "lb-zustand bereit", html: tastenbild("haken") + `<b>${L.bereitWort}</b>` }) : p.ping >= PING_WARN_MS ? h("span", { class: "lb-zustand langsam", text: L.langsam }) : null;
    return h("div", { class: "lb-p" + (ich ? " me" : "") + (weg ? " away" : "") + (p.ready ? " fertig" : ""), attrs: { role: "listitem" }, style: { "--pc": lookOf(p.slot).farbe } },
      ich ? h("span", { class: "lb-du", text: "Du" }) : null, h("span", { class: "lb-p-nr", text: `P${p.slot + 1}` }), levelStern(k.stufe),
      h("span", { class: "lb-med", attrs: { role: "img", "aria-label": fill(L.medaillen, { n: k.medaillen }) }, html: img(medailleArt("schwer")) + `<b>${fmtInt(k.medaillen)}</b>` }),
      h("span", { class: "lb-name" }, bildnis(k.bild), h("b", { class: "lb-pname", text: p.name }), p.host ? h("span", { class: "lb-krone", html: icon("krone"), attrs: { role: "img", "aria-label": L.host }, title: L.host }) : null), zustand, info);
  }

  /** „i“: mehr über einen Spieler; der Host kann ihn hier entfernen. */
  private spielerFenster(id: string): void {
    const p = this.room?.players.find((x) => x.id === id);
    if (!p) return;
    const held = this.c.tower.get(p.karte.bild) ?? this.c.helden.find((d) => d.id === p.karte.bild), zeile = (a: string, b: string) => [h("dt", { text: a }), h("dd", { text: b })];
    const f = fenster({
      titel: p.name, cls: "co-fenster lb-karteikarte",
      inhalt: [h("div", { class: "fr-karte" }, bildnis(p.karte.bild), h("dl", { class: "lb-daten" }, ...zeile(L.platz, `P${p.slot + 1} · ${lookOf(p.slot).name}${p.host ? ` · ${L.host}` : ""}`), ...zeile(L.stufe, String(p.karte.stufe)), ...zeile(L.held, held?.name ?? ""), ...zeile(L.medaillenWort, fmtInt(p.karte.medaillen)), ...zeile(L.siege, fmtInt(p.karte.siege)),
        ...(p.status === "da" && p.ping > 0 ? zeile(L.verbindung, `${p.ping} ms`) : [])))],
      tasten: this.host && p.id !== this.me && this.room?.phase === "lobby" ? [{ text: L.entfernen, icon: "tuer", art: "danger", on: () => this.askKick(p) }] : [],
    });
    this.el.append(f.el);
  }

  // ---------- Unten ----------

  private lageText(r: RoomView): string {
    const da = r.players.filter((p) => p.status === "da"), bereit = da.filter((p) => p.ready).length;
    if (r.phase === "spiel") return L.laeuft;
    if (r.phase === "ende") return this.host ? L.endeHost : L.endeGast;
    if (r.startIn !== undefined) return fill(bereit === da.length ? L.startAlle : L.startBald, { n: r.startIn });
    if (da.length < MIN_PLAYERS) return r.offen ? L.alleinOffen : this.host ? L.allein : L.warte;
    if (bereit === da.length - 1) { const p = da.find((x) => !x.ready)!; return p.id === this.me ? L.aufDich : fill(L.wartetAuf, { name: p.name }); }
    return fill(L.bereitVon, { n: bereit, max: da.length });
  }

  private tastenTeile(r: RoomView): (HTMLElement | null)[] {
    if (r.phase === "spiel") return [];
    if (r.phase === "ende") return this.host ? [this.gross("lb-nochmal", L.nochmal, "gruen", () => this.msg({ t: "again" })), this.gross("lb-aendern", L.aendern, "blau", () => this.msg({ t: "lobby" }))] : [];
    const ich = r.players.find((p) => p.id === this.me), allein = r.players.filter((p) => p.status === "da").length < MIN_PLAYERS, an = !!ich?.ready;
    const bereit = this.gross("lb-ready", L.bereit, allein ? "matt" : an ? "an" : "gruen puls", () => { if (allein) this.sag(L.nichtAllein); else this.msg({ t: "ready", on: !an }); }, an ? "haken" : undefined);
    bereit.setAttribute("aria-pressed", String(an));
    if (allein) bereit.setAttribute("aria-disabled", "true");
    return [this.host ? (r.offen ? this.gross("lb-privat", L.privat, "blau", () => this.msg({ t: "offen", on: false }), undefined, L.privatAria) : this.gross("lb-offen", L.oeffentlich, "gruen", () => this.msg({ t: "offen", on: true }), undefined, L.oeffentlichAria)) : null, bereit];
  }

  private gross(cls: string, wort: string, farbe: string, on: () => void, zeichen?: "haken", label?: string): HTMLButtonElement {
    const b = button(`lb-gross ${cls} ${farbe}`, `<span>${zeichen ? tastenbild(zeichen) : ""}<b>${wort}</b></span>`, on, label);
    b.dataset.f = cls;
    return b;
  }

  // ---------- Fenster ----------

  /** Wer von den Freunden gerade da ist, mit „Einladen“. */
  private ladeFenster(): void {
    const F = TEXTS.ui.freunde, liste = h("div", { class: "sz-liste", attrs: { role: "list" } });
    freunde.oeffnen();
    const male = (): void => {
      const l = anwesend().filter((x) => freunde.statusVon(x.code).raum !== this.room?.code);
      liste.replaceChildren(...(l.length ? l.map((x) => freundKurz(x, { beitreten: () => {}, einladen: (code) => { if (this.room) freunde.einladen(code, this.room.code); } }, true)) : [h("p", { class: "fr-leer", text: freunde.verbindung === "an" ? F.niemand : freunde.verbindung === "verbinden" ? F.verbinden : F[freunde.verbindung as "aus"] })]));
    };
    const ab = freunde.on(male), f = fenster({ titel: F.ladeTitel, inhalt: [F.ladeText, liste], tasten: [{ text: L.linkTeilen, icon: "teilen", art: "primary", on: () => { ab(); void this.share(); } }], cls: "co-fenster", zu: ab });
    male();
    this.off.push(ab);
    this.el.append(f.el);
  }

  /** „So funktioniert Koop“ mit der Einstellung, wem die Bananen gehören, und den Eckdaten der Partie. */
  private regeln(): void {
    const r = this.room;
    if (!r) return;
    const art = r.settings.art ?? r.settings.mode, m = partieModus(this.c, r.settings.mode, art), frei = this.host && r.phase === "lobby";
    const namen: Record<Beute, string> = { verursacher: L.beuteVerursacher, geteilt: L.beuteGeteilt };
    let wert = r.settings.beute;
    const text = h("p", { class: "lb-beutetext" }), wahl = h("div", { class: "lb-beute", attrs: { role: "radiogroup", "aria-label": L.beute } });
    const male = () => {
      wahl.replaceChildren(...(["verursacher", "geteilt"] as Beute[]).filter((k) => frei || k === wert).map((k) => {
        const b = button(k === wert ? "an" : "", `<span>${namen[k]}</span>`, () => { if (!frei || k === wert) return; wert = k; this.setze({ beute: k }); male(); });
        b.setAttribute("role", "radio");
        b.setAttribute("aria-checked", String(k === wert));
        return b;
      }));
      text.textContent = T[wert];
    };
    male();
    const f = fenster({
      titel: L.regeln, cls: "co-fenster breit lb-regelfenster", tasten: [],
      inhalt: [...(m ? [h("p", { class: "lb-eckdaten", text: fill(L.eckdaten, { modus: artName(this.c, m.id, art), von: m.startRunde ?? 1, bis: m.runden, leben: m.leben, n: fmtInt(startBananen(m, Math.max(MIN_PLAYERS, r.players.length))) }) })] : []),
        h("div", { class: "lb-beutezeile" }, h("b", { text: L.beute }), wahl, text), h("ul", {}, ...[L.regelBereit, L.regelTeilung, T.eigene, L.regelHelfen, L.regelHost, T.mehrSpieler, L.regelWeg].map((t) => h("li", { text: t })))],
    });
    this.el.append(f.el);
  }

  private async copyCode(): Promise<void> {
    const code = this.room?.code;
    if (code) this.sag(fill((await kopiere(code)) ? L.kopiert : L.codeIst, { code }));
  }

  /** Web Share API, sonst den Link kopieren (12.1 Nr. 2). */
  private async share(): Promise<void> {
    const code = this.room?.code;
    if (!code) return;
    const url = inviteLink(code), r = await teile(fill(L.einladung, { code }), url);
    if (r !== "geteilt") this.sag(r ? L.linkKopiert : url);
  }

  private askKick(p: LobbyPlayer): void { this.confirm(fill(L.entfernenFrage, { name: p.name }), fill(L.entfernenText, { name: p.name }), L.entfernen, () => this.msg({ t: "kick", id: p.id })); }

  private askLeave(): void {
    if (this.modal) { this.closeModal(); return; }
    this.confirm(L.verlassenFrage, this.host && (this.room?.players.length ?? 0) > 1 ? L.verlassenHost : L.verlassenText, L.verlassenTaste, () => this.hub.leave());
  }

  private confirm(title: string, text: string, yes: string, act: () => void): void {
    this.closeModal();
    const f = fenster({ titel: title, farbe: "grau", inhalt: [text], tasten: [{ text: L.zurueck, icon: "zurueck", on: () => { this.modal = null; } }, { text: yes, icon: "tuer", art: "danger", on: () => { this.modal = null; act(); } }], zu: () => { this.modal = null; } });
    this.modal = f.schliessen;
    this.el.append(f.el);
  }

  private closeModal(): void { this.modal?.(); this.modal = null; }

  private sag(text: string): void {
    const el = h("div", { class: "toast", text });
    el.addEventListener("click", () => el.remove());
    this.meldung.replaceChildren(el);
    setTimeout(() => el.classList.add("weg"), 2500);
    setTimeout(() => el.remove(), 2700);
  }

  dispose(): void {
    listeZu();
    for (const f of this.off) f();
    this.hinten.dispose();
    window.removeEventListener("keydown", this.onKey);
    this.el.remove();
  }
}

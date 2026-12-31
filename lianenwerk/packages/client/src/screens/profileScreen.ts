// Profil: Kopf mit Bild, Banner und Level, Medaillen, Top-Helden und Top-Affen, dazu alle Werte nach Gruppen. „Spielerwerte“ zeigt alles und
// setzt Haken, „Öffentliche Werte“ zeigt, was Freunde sehen. Rechts stehen einzelne Affen. Unten die gleiche Seite für Freunde (FreundProfil).
import { TEILEN_MAX } from "@sim/belohnungen";
import type { Content } from "@sim/content";
import { zeigeFreundCode } from "@sim/net/freunde";
import { masterTitle, xpForLevel, xpPerMaster } from "@sim/progression";
import { TEXTS, fill } from "@sim/texts";
import { hakenbild } from "../kunst/belohnungsbilder";
import { avatar } from "../kunst/profilbilder";
import { bildAdresse } from "../kunst/stil";
import { stern } from "../kunst/teile";
import { profile } from "../store/app";
import type { Freund } from "../store/freunde";
import { freunde } from "../store/freundeApp";
import { NAME_MAX } from "../store/profile";
import { GRUPPEN, geteilteWerte, medaillenListe, topListe, wertName, wertText, werte, type WertGruppe } from "../store/werte";
import { Bildwaehler } from "../ui/bildwaehler";
import { button, fmtInt, h, silben } from "../ui/dom";
import { freundTaste, statusZeile, tagWort, type FreundWege } from "../ui/freundTeile";
import { icon } from "../ui/icons";
import { DorfHinten, ecktaste, img, kopfBild, tastenbild } from "../ui/kartenteile";
import { Blase, fenster } from "../ui/komponenten";
import { profilKopf, profilMedaillen, profilSeite, profilTop, wertZeile } from "../ui/profilteile";
import { towerIconUrl } from "../ui/sprites";
import { schalter } from "./settingsView";

const T = TEXTS.ui.profil;

export class ProfileScreen {
  readonly el: HTMLElement;
  private hinten: DorfHinten;
  private karte = h("main", { class: "pr-karte" });
  private rechts = h("aside", { class: "pr-rechts", attrs: { "aria-label": T.bestimmte } });
  private meldung = h("p", { class: "sr-only", attrs: { role: "status" } });
  private blase: Blase;
  private waehler: Bildwaehler | null = null;
  /** Alle Werte mit Haken statt nur der geteilten. */
  private alle = false;
  private gruppe: WertGruppe = "gesamt";
  private offen = false;
  private affe: string | null = null;
  private unsub: () => void;
  private onKey = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || e.defaultPrevented || this.el.querySelector(".modal, .bw-seite")) return;
    e.preventDefault();
    if (this.offen) { this.offen = false; this.zeichne(); this.fokus("gruppe"); return; }
    this.zurueck();
  };

  constructor(parent: HTMLElement, private c: Content, private zurueck: () => void) {
    this.el = profilSeite("", T.titel);
    this.hinten = new DorfHinten(this.el);
    this.blase = new Blase("fr-blase", this.el);
    this.el.append(this.hinten.el, h("h1", { class: "sr-only", text: T.titel }), ecktaste("zurueck", "oben-links", zurueck, T.zurueck), h("div", { class: "pr-seite" }, this.karte, this.rechts), this.meldung);
    parent.append(this.el);
    window.addEventListener("keydown", this.onKey);
    // Tippen neben die offene Gruppenwahl schließt sie
    this.el.addEventListener("click", (e) => { if (this.offen && !(e.target as HTMLElement).closest(".pr-wahl")) { this.offen = false; this.zeichne(); } });
    this.unsub = profile.subscribe(() => this.zeichne());
    this.zeichne();
    setTimeout(() => this.el.querySelector<HTMLElement>(".ecktaste")?.focus({ preventScroll: true }), 0);
  }

  private fokus(k: string): void { this.el.querySelector<HTMLElement>(`[data-fokus="${k}"]`)?.focus({ preventScroll: true }); }

  private zeichne(): void {
    const p = profile.value, xp = profile.xpStand, titel = masterTitle(profile.pr, p.meister), frei = !profile.readonly;
    const fokus = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>("[data-fokus]")?.dataset.fokus, rollen = [".pr-karte", ".pr-medaillen .pr-feld", ".pr-werte .pr-feld", ".pr-affen"], hoehe = rollen.map((s) => this.el.querySelector(s)?.scrollTop ?? 0), seitlich = this.el.querySelector(".pr-affen")?.scrollLeft ?? 0;
    const wechsel = button("pr-taste", `<b>${this.alle ? T.oeffentlich : T.spielerwerte}</b>`, () => { this.alle = !this.alle; this.affe = null; this.offen = false; this.zeichne(); });
    wechsel.dataset.fokus = "wechsel";
    const rad = this.alle && frei ? button("pr-taste rund", tastenbild("zahnrad"), () => this.teilen(), T.einstellungen) : null;
    if (rad) rad.dataset.fokus = "rad";
    this.karte.replaceChildren(
      profilKopf({ name: p.name, bild: avatar(p.bild), banner: p.banner, level: p.level, xp: xp.xp, ziel: xp.ziel, meister: xp.meister, titel: titel ? fill(T.meister, { n: p.meister, titel }) : "", freunde: freunde.liste.value.freunde.length }, [wechsel, rad],
        frei ? { bild: () => this.waehle("avatare"), banner: () => this.waehle("banner"), name: () => this.name() } : undefined),
      ...(profile.hinweis ? [h("p", { class: "pr-warn", html: icon("info") }, h("span", { text: profile.hinweis }))] : []),
      profilMedaillen(medaillenListe(p)), profilTop(this.c, topListe(p, true), topListe(p, false)), this.werteBlock());
    this.zeichneAffen();
    // Die Gruppenwahl klappt nach unten auf und bleibt innerhalb der Karte
    const liste = this.el.querySelector<HTMLElement>(".pr-liste");
    if (liste) liste.style.maxHeight = Math.max(150, this.karte.getBoundingClientRect().bottom - liste.getBoundingClientRect().top - 4) + "px";
    rollen.forEach((s, i) => { const x = this.el.querySelector(s); if (x) x.scrollTop = hoehe[i]; });
    const a = this.el.querySelector(".pr-affen"); if (a) a.scrollLeft = seitlich;
    if (fokus && !this.el.querySelector(".modal, .bw-seite")) this.fokus(fokus);
  }

  private werteBlock(): HTMLElement {
    if (this.affe) return this.affenBlock(this.affe);
    if (!this.alle) {
      const l = geteilteWerte(profile);
      return h("section", { class: "pr-block pr-werte" }, h("h2", { text: T.gruppe.gesamt }), h("div", { class: "pr-feld", attrs: { "data-scroll": "" } }, l.length ? h("ul", {}, ...l.map(([id, n]) => wertZeile(wertName(id), wertText(id, n)))) : h("p", { text: T.keineWerte })));
    }
    const t = profile.value.teilen, kopf = button("pr-gruppe", `<b>${T.gruppe[this.gruppe]}</b><i></i>`, () => { this.offen = !this.offen; this.zeichne(); }, `${T.gruppeWahl}: ${T.gruppe[this.gruppe]}`);
    kopf.setAttribute("aria-expanded", String(this.offen)); kopf.dataset.fokus = "gruppe";
    const wahl = h("div", { class: "pr-wahl" + (this.offen ? " offen" : "") }, kopf, this.offen ? h("div", { class: "pr-liste", attrs: { "data-scroll": "" } }, ...GRUPPEN.map((g) => {
      const b = button(g === this.gruppe ? "an" : "", `<b>${T.gruppe[g]}</b>`, () => { this.gruppe = g; this.offen = false; this.zeichne(); this.el.querySelector(".pr-werte .pr-feld")!.scrollTop = 0; this.fokus("gruppe"); });
      b.setAttribute("aria-pressed", String(g === this.gruppe));
      return b;
    })) : null);
    return h("section", { class: "pr-block pr-werte wahl" }, h("div", { class: "pr-werte-kopf" }, wahl, h("span", { class: "pr-zahl" + (t.an ? "" : " aus"), text: t.an ? fill(T.teilen, { n: geteilteWerte(profile).length, max: TEILEN_MAX }) : T.teilenAus })),
      h("div", { class: "pr-feld", attrs: { "data-scroll": "" } }, h("ul", {}, ...werte(profile, this.c, this.gruppe).map((w) => {
        if (w.n === undefined || profile.readonly) return wertZeile(T.werte[w.id], w.text ?? wertText(w.id, w.n!));
        const an = t.werte.includes(w.id), name = T.werte[w.id];
        const b = button("pr-haken" + (an ? " an" : ""), an ? img(bildAdresse("haken", hakenbild)) : "", () => { if (!profile.teileWert(w.id)) this.voll(w.id); }, fill(T.teilenAria, { name }));
        b.setAttribute("role", "checkbox"); b.setAttribute("aria-checked", String(an)); b.dataset.fokus = "haken-" + w.id;
        return wertZeile(name, wertText(w.id, w.n), b);
      }))));
  }
  private voll(id: string): void { const b = this.el.querySelector(`[data-fokus="haken-${id}"]`), text = fill(T.teilenVoll, { max: TEILEN_MAX }); if (b) this.blase.zeige(b.getBoundingClientRect(), "links", [h("p", { text })], 2600); this.meldung.textContent = text; }

  /** Werte eines einzelnen Affen oder Helden. */
  private affenBlock(id: string): HTMLElement {
    const p = profile.value, d = this.c.tower.get(id)!, [platzer, schaden, bananen] = p.stats.affen[id] ?? [0, 0, 0], held = id[0] === "H", stufen = p.turmStufen[id], A = T.affe;
    return h("section", { class: "pr-block pr-werte" }, h("h2", { text: d.name }), h("div", { class: "pr-feld", attrs: { "data-scroll": "" } }, h("ul", {},
      wertZeile(held ? A.dabei : A.gebaut, fmtInt(p.stats.turmNutzung[id] ?? 0)), wertZeile(A.platzer, fmtInt(platzer)), wertZeile(A.schaden, fmtInt(schaden)), ...(bananen ? [wertZeile(A.bananen, fmtInt(bananen))] : []),
      ...(held ? [] : [wertZeile(A.xp, fmtInt(p.turmXp[id] ?? 0)), wertZeile(A.stufe, (stufen ?? [0, 0, 0]).join(" – "))]))));
  }

  private zeichneAffen(): void {
    const nutzung = profile.value.stats.turmNutzung, da = [...this.c.helden, ...this.c.towers].filter((d) => nutzung[d.id]).sort((a, b) => nutzung[b.id] - nutzung[a.id]);
    const eintrag = (id: string | null, bild: string, name: string): HTMLElement => {
      const an = this.affe === id, b = button("pr-affe" + (an ? " an" : ""), `<i>${bild}</i><b>${silben(name)}</b>`, () => { this.affe = id; this.offen = false; this.zeichne(); if (matchMedia("(max-aspect-ratio: 1/1)").matches) this.el.querySelector(".pr-werte")?.scrollIntoView({ block: "nearest" }); }, name);
      b.setAttribute("aria-pressed", String(an)); b.dataset.fokus = "affe-" + id;
      return b;
    };
    this.rechts.replaceChildren(h("h2", { class: "pr-band", text: T.bestimmte }), h("div", { class: "pr-affen", attrs: { "data-scroll": "" } }, eintrag(null, img(bildAdresse("stern", stern)), T.alleAffen), ...da.map((d) => eintrag(d.id, img(towerIconUrl(d)), d.name))));
  }

  private waehle(tab: "avatare" | "banner"): void { this.waehler = new Bildwaehler(this.el, tab, () => { this.waehler = null; this.zeichne(); }); }

  private teilen(): void {
    const s = h("div", { class: "pr-schalter" }, h("span", { text: T.teilenSchalter }), schalter(profile.value.teilen.an, (an) => profile.schalteTeilen(an), T.teilenSchalter));
    this.el.append(fenster({ titel: T.teilenTitel, inhalt: [T.teilenText, s], zu: () => this.fokus("rad"), tasten: [{ text: T.teilenGut, icon: "haken", art: "primary", on: () => this.fokus("rad") }] }).el);
  }

  private name(): void {
    const max = { n: NAME_MAX }, input = h("input", { class: "pf-input", attrs: { type: "text", maxlength: String(NAME_MAX), value: profile.value.name, "aria-label": fill(T.nameFeld, max), autocomplete: "off", spellcheck: "false", enterkeyhint: "done" } });
    const sag = h("p", { class: "fr-sag fehler", attrs: { role: "status", hidden: "" } }), zu = () => this.el.querySelector<HTMLElement>(".pr-namen")?.focus({ preventScroll: true });
    const ok = button("big-btn primary", icon("haken") + `<span>${T.nameJa}</span>`, () => speichern());
    const speichern = () => { const n = profile.rename(input.value); if (!n) { sag.hidden = false; sag.textContent = fill(T.nameLeer, max); input.focus(); return; } f.schliessen(); zu(); this.meldung.textContent = fill(T.nameNeu, { name: n }); };
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); speichern(); } });
    const f = fenster({ titel: T.nameTitel, cls: "pr-name-fenster", zu, inhalt: [input, sag, ok], tasten: [] });
    this.el.append(f.el);
    setTimeout(() => { input.focus(); input.select(); }, 30);
  }

  dispose(): void { this.unsub(); this.waehler?.dispose(); this.blase.el.remove(); this.hinten.dispose(); window.removeEventListener("keydown", this.onKey); this.el.remove(); }
}

/** Profil eines Freundes: liegt über der Freunde-Seite und zeigt nur, was dessen Gerät geteilt hat (Stand vom letzten Treffen). */
export class FreundProfil {
  readonly el: HTMLElement;
  private onKey = (e: KeyboardEvent) => { if (e.key !== "Escape") return; e.preventDefault(); e.stopImmediatePropagation(); this.schliesse(); };

  constructor(parent: HTMLElement, c: Content, f: Freund, w: FreundWege, private zu: () => void) {
    const p = f.profil, pr = profile.pr, meister = f.stufe >= pr.maxLevel, ziel = meister ? xpPerMaster(pr) : xpForLevel(pr, f.stufe), F = TEXTS.ui.freunde;
    const zeile = (k: string, v: HTMLElement | string) => h("div", {}, h("dt", { text: k }), h("dd", {}, v));
    const l: [string, string][] = p ? p.w.map(([id, n]): [string, string] => [wertName(id), wertText(id, n)]).filter(([k]) => k) : [];
    if (!l.length) l.push([F.siege, fmtInt(f.siege)], [F.medaillen, fmtInt(f.medaillen)]);
    this.el = profilSeite("pr-freund", fill(F.info, { name: f.name }));
    this.el.append(ecktaste("zurueck", "oben-links", () => this.schliesse(), T.zurueck), h("div", { class: "pr-seite" },
      h("main", { class: "pr-karte" }, profilKopf({ name: f.name, bild: f.avatar ? avatar(f.avatar) : kopfBild(f.bild), banner: f.banner ?? "B01", level: f.stufe, xp: p?.x, ziel, meister, freunde: p?.f }, [freundTaste(f, w)]),
        ...(p ? [profilMedaillen(p.m), profilTop(c, p.h, p.t)] : []),
        h("section", { class: "pr-block pr-werte" }, h("h2", { text: T.gruppe.gesamt }), h("div", { class: "pr-feld", attrs: { "data-scroll": "" } }, h("ul", {}, ...l.map(([k, v]) => wertZeile(k, v))), p ? null : h("p", { text: fill(T.privat, { name: f.name }) })))),
      h("aside", { class: "pr-rechts" }, h("h2", { class: "pr-band", text: T.freund }), h("dl", { class: "pr-angaben" }, zeile(T.status, statusZeile(f)), zeile(T.held, c.helden.find((d) => d.id === f.bild)?.name ?? "–"), zeile(T.seit, tagWort(f.seit) || "–"), zeile(T.code, zeigeFreundCode(f.code))))));
    if (!p) this.el.classList.add("privat");
    window.addEventListener("keydown", this.onKey, true);
    parent.append(this.el);
    setTimeout(() => this.el.querySelector<HTMLElement>(".ecktaste")?.focus({ preventScroll: true }), 0);
  }
  schliesse(): void { this.dispose(); this.zu(); }
  dispose(): void { window.removeEventListener("keydown", this.onKey, true); this.el.remove(); }
}

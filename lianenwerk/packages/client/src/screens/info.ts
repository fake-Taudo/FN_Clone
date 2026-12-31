// Info, Credits, Datenschutz, Impressum (17.4). Betreiberangaben kommen aus config.json;
// solange sie leer sind, steht dort sichtbar „Vom Betreiber auszufüllen“.
import { button, h } from "../ui/dom";
import { icon } from "../ui/icons";
import { blattband } from "../ui/komponenten";
import { APP_VERSION, OPEN_FIELD, OPERATOR } from "../appInfo";
import { PREFIX } from "../store/storage";
import { TEXTS } from "@sim/texts";

type Tab = "info" | "datenschutz" | "impressum";

export class InfoScreen {
  readonly el: HTMLElement;
  private body: HTMLElement;
  private tabs: HTMLElement;
  private current: Tab = "info";
  private onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); this.back(); } };

  constructor(parent: HTMLElement, private back: () => void) {
    this.tabs = h("div", { class: "st-tabs info-tabs", attrs: { role: "tablist" } });
    this.body = h("div", { class: "info-body", attrs: { role: "tabpanel", tabindex: "0" } });
    this.el = h("div", { class: "screen info-screen" },
      h("div", { class: "card mit-band info-card settings-card" },
        blattband("Info"), button("round-btn fenster-x mode-back", icon("zurueck"), () => this.back(), "Zurück zum Hauptmenü"),
        this.tabs,
        this.body,
      ),
    );
    parent.append(this.el);
    this.render();
    window.addEventListener("keydown", this.onKey);
    setTimeout(() => (this.tabs.querySelector("button") as HTMLElement | null)?.focus({ preventScroll: true }), 0);
  }

  private render(): void {
    this.tabs.innerHTML = "";
    const all: [Tab, string, string][] = [["info", "Über das Spiel", "info"], ["datenschutz", "Datenschutz", "schloss"], ["impressum", "Impressum", "haus"]];
    for (const [id, label, ic] of all) {
      const on = id === this.current;
      const b = h("button", { class: "st-tab" + (on ? " on" : ""), html: icon(ic) + `<span>${label}</span>`, attrs: { type: "button", role: "tab", "aria-selected": String(on) } });
      b.addEventListener("click", () => { this.current = id; this.render(); });
      this.tabs.append(b);
    }
    this.body.innerHTML = "";
    this.body.scrollTop = 0;
    if (this.current === "info") this.body.append(...about());
    else if (this.current === "datenschutz") this.body.append(...privacy());
    else this.body.append(...imprint());
  }

  dispose(): void {
    window.removeEventListener("keydown", this.onKey);
    this.el.remove();
  }
}

function sec(title: string, ...kids: (HTMLElement | string)[]): HTMLElement {
  return h("section", { class: "info-sec" }, h("h3", { text: title }), ...kids);
}

function p(text: string): HTMLElement { return h("p", { text }); }

/** Betreiberangabe oder sichtbarer Hinweis, dass sie noch fehlt. */
function field(v: string): HTMLElement {
  if (!v) return h("span", { class: "info-open", text: OPEN_FIELD });
  const span = h("span", { class: "info-val" });
  v.split("\n").forEach((line, i) => { if (i) span.append(h("br")); span.append(line); });
  return span;
}

function about(): HTMLElement[] {
  return [
    sec("Lianenwerk",
      p(TEXTS.ui.info.geschichte1 + " " + TEXTS.ui.info.geschichte2),
      h("p", { class: "info-meta" }, h("b", { text: "Version " }), APP_VERSION),
    ),
    sec("Credits",
      h("p", {}, "Spielidee und Entwurf: ", field(OPERATOR.name)),
      p("Grafik, Figuren, Karten und Musik entstehen beim Spielen im Browser aus Programmcode. Es gibt keine fremden Bilder, Klänge oder Figuren."),
      h("p", {}, "Schrift: Fredoka, unter der SIL Open Font License. ", h("a", { text: "Lizenztext", attrs: { href: "fonts/OFL.txt", target: "_blank", rel: "noopener" } })),
    ),
    sec("Ohne Konto, nur auf deinem Gerät",
      p("Lianenwerk braucht keine Anmeldung. Alles, was das Spiel speichert, bleibt im Speicher deines Browsers auf diesem Gerät. Unter Einstellungen → Daten kannst du es exportieren, importieren oder löschen."),
    ),
  ];
}

function privacy(): HTMLElement[] {
  return [
    sec("Kurz gesagt",
      p("Lianenwerk sammelt keine persönlichen Daten und braucht kein Konto. Es gibt keine Tracker, keine Werbung, keine Analyse-Werkzeuge und keine Skripte oder Schriften von fremden Servern."),
    ),
    sec("Was gespeichert wird",
      p(`Was Lianenwerk speichert, zum Beispiel deine Einstellungen, liegt im lokalen Speicher deines Browsers unter Schlüsseln, die mit „${PREFIX}“ beginnen. Diese Daten bleiben auf deinem Gerät. Nur für „Zusammen spielen“ und „Freunde“ geht ein kleiner Teil davon an den Koop-Server, siehe unten. Du kannst sie jederzeit unter Einstellungen → Daten löschen oder als Datei sichern.`),
    ),
    sec("Beim Laden der Seite",
      p("Wenn du Lianenwerk öffnest, ruft dein Browser die Spieldateien vom Server des Betreibers ab. Dabei verarbeitet der Hosting-Anbieter technisch nötige Angaben wie deine IP-Adresse, um die Dateien auszuliefern. Lianenwerk selbst wertet diese Angaben nicht aus."),
    ),
    sec("Zusammen spielen",
      p(`Nur wenn du „Zusammen spielen“ wählst, verbindet sich das Spiel mit dem Koop-Server. Der Server bekommt dabei deinen Spielernamen, welche Türme du freigeschaltet hast, und deine Befehle im Raum (Türme bauen, ${TEXTS.ui.koop.senden}, Schnell-Chat, Marker). Freien Text gibt es nicht. Bei „Schnelles Spiel“ und der Koop-Tagesaufgabe triffst du auch Unbekannte: Sie sehen deinen Spielernamen.`),
      p("Räume liegen nur im Arbeitsspeicher des Servers und verschwinden, sobald alle gegangen sind (spätestens nach 30 Minuten ohne Spieler). Nichts davon wird auf Dauer gespeichert oder ausgewertet. Wie beim Laden der Seite sieht der Hosting-Anbieter technisch nötige Verbindungsdaten wie deine IP-Adresse."),
    ),
    sec("Freunde",
      p("Einen Freundschaftscode bekommst du erst, wenn du die Seite „Freunde“ zum ersten Mal öffnest. Ab dann verbindet sich das Spiel mit dem Koop-Server, solange es offen ist. Der Server bekommt den Schlüssel zu deinem Code, die Codes von deiner Freundesliste, deinen Spielernamen, Held, Level, Medaillen und Siege, und ob du im Menü, in einem Raum oder in einer Partie bist."),
      p("Diese Angaben sehen nur deine Freunde und alle, denen du eine Anfrage schickst. Ob du gerade spielst, kannst du auf der Freunde-Seite verbergen. Der Server hält alles nur im Arbeitsspeicher und vergisst es, sobald du das Spiel schließt. Deine Freundesliste liegt nur auf deinem Gerät."),
      p("Dein Profil geht mit, damit deine Freunde es ansehen können: Bild, Banner, XP, die Zahl deiner Freunde, deine Medaillen, deine drei meistbenutzten Helden und Affen und die bis zu sieben Werte, die du unter „Öffentliche Werte“ angehakt hast. Mit dem Zahnrad im Profil schaltest du das aus. Dann sehen Freunde nur noch Name, Held, Level, Medaillenzahl und Siege."),
    ),
    sec("Verantwortlich",
      h("p", {}, field(OPERATOR.name)),
      h("p", {}, field(OPERATOR.anschrift)),
      h("p", {}, "Kontakt: ", field(OPERATOR.kontakt)),
    ),
  ];
}

function imprint(): HTMLElement[] {
  return [
    sec("Angaben zum Betreiber",
      h("p", {}, h("b", { text: "Name: " }), field(OPERATOR.name)),
      h("p", {}, h("b", { text: "Anschrift: " }), field(OPERATOR.anschrift)),
      h("p", {}, h("b", { text: "Kontakt: " }), field(OPERATOR.kontakt)),
    ),
    sec("Hinweis",
      p("Die Angaben trägt der Betreiber in die Datei config.json ein (BETREIBER_NAME, BETREIBER_ANSCHRIFT, BETREIBER_KONTAKT)."),
    ),
  ];
}

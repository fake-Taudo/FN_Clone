// Verbindung für Freunde: läuft neben dem Spiel, solange die Seite sichtbar ist und das Gerät einen Freundschaftscode hat.
// Der Server vergisst alles beim Trennen; deshalb schickt dieses Gerät seine Liste bei jedem Verbinden und bei jeder Änderung.
import { EINLADUNG_SEKUNDEN, type Einladung, type FreundKarte, type FreundOrt, type FreundStatus } from "@sim/net/freunde";
import { PROTOCOL_VERSION, type FreundMsg, type ServerMsg } from "@sim/net/protocol";
import { healthUrl, koopServerUrl } from "../appInfo";
import { FreundeListe, type Aenderung, type HinzuErgebnis } from "../store/freunde";
import type { Store } from "../store/storage";
import { hasWebSocket } from "./coopClient";

/** „fenster“: Dasselbe Gerät ist in einem anderen Fenster verbunden. „alt“: Seite neu laden. */
export type Verbindung = "aus" | "verbinden" | "an" | "fenster" | "alt";
export type FreundEreignis = { art: "stand" } | { art: "angenommen"; name: string; bild: string } | { art: "anfrage"; name: string; bild: string } | { art: "einladung"; einladung: Einladung } | { art: "geladen"; code: string; ok: boolean };

/** Wartezeiten zwischen den Versuchen (Sekunden). Der Gratis-Server braucht zum Aufwachen bis zu einer Minute. */
const WARTEN = [2, 5, 10, 20, 40, 60];
/** So lange bleibt die Verbindung noch stehen, wenn die Seite in den Hintergrund geht. */
const HINTERGRUND_MS = 45_000;

export class FreundeDienst {
  readonly liste: FreundeListe;
  verbindung: Verbindung = "aus";
  private status = new Map<string, { status: FreundStatus; raum?: string }>();
  private laden = new Map<string, Einladung & { um: number }>();
  private ws: WebSocket | null = null;
  private versuch = 0;
  private timer = 0;
  private sendeT = 0;
  private wegT = 0;
  private ort: FreundOrt = "menue";
  private raum: string | null = null;
  private hoerer = new Set<(e: FreundEreignis) => void>();

  constructor(store: Store, readonly karte: () => FreundKarte) {
    this.liste = new FreundeListe(store);
    document.addEventListener("visibilitychange", () => {
      clearTimeout(this.wegT);
      if (document.hidden) this.wegT = window.setTimeout(() => this.trenne("aus"), HINTERGRUND_MS);
      else { this.versuch = 0; this.verbinde(); }
    });
    this.verbinde();
  }

  on(fn: (e: FreundEreignis) => void): () => void { this.hoerer.add(fn); return () => this.hoerer.delete(fn); }
  private melde(e: FreundEreignis): void { for (const fn of [...this.hoerer]) fn(e); }

  statusVon(code: string): { status: FreundStatus | "unbekannt"; raum?: string } { return this.verbindung === "an" ? this.status.get(code) ?? { status: "offline" } : { status: "unbekannt" }; }
  get einladungen(): Einladung[] {
    const jetzt = Date.now();
    for (const [k, e] of this.laden) if (jetzt - e.um > EINLADUNG_SEKUNDEN * 1000) this.laden.delete(k);
    return [...this.laden.values()];
  }
  /** Anfragen und Einladungen, die auf eine Antwort warten (Abzeichen an „Freunde“). */
  get wartet(): number { return this.liste.value.eingang.length + this.einladungen.length; }
  erledigt(von: string): void { if (this.laden.delete(von)) this.melde({ art: "stand" }); }

  /** Freunde-Seite geöffnet: Beim ersten Mal entsteht der Code; ab jetzt hält das Gerät die Verbindung. */
  oeffnen(): void { this.liste.anlegen(); this.neuVerbinden(); }
  /** Aktualisieren-Taste und Rückkehr aus einem anderen Fenster. */
  neuVerbinden(): void { this.versuch = 0; if (this.verbindung === "an") this.sende(); else { if (this.verbindung !== "alt") this.verbindung = "aus"; clearTimeout(this.timer); this.timer = 0; if (!this.ws) this.verbinde(); } }

  /** Nach Import oder Löschen der Daten: Liste neu lesen und mit der neuen Kennung verbinden. */
  neuLaden(): void { this.trenne("aus"); this.verbindung = "aus"; this.laden.clear(); this.liste.lade(); this.versuch = 0; this.verbinde(); this.melde({ art: "stand" }); }

  hinzufuegen(eingabe: string): HinzuErgebnis { const r = this.liste.hinzufuegen(eingabe); this.sende(); return r; }
  annehmen(code: string): void { this.liste.annehmen(code); this.sende(); }
  ablehnen(code: string): void { this.liste.ablehnen(code); this.sende(); }
  zurueckziehen(code: string): void { this.liste.zurueckziehen(code); this.sende(); }
  entfernen(code: string): void { this.liste.entfernen(code); this.laden.delete(code); this.sende(); }
  schalte(k: "codeZeigen" | "sichtbar" | "anfragen", an: boolean): void { this.liste.schalte(k, an); if (k !== "codeZeigen") this.sende(); this.melde({ art: "stand" }); }

  /** Wo man gerade ist und in welchem Raum man wartet. */
  wo(ort: FreundOrt, raum: string | null = null): void { if (ort === this.ort && raum === this.raum) return; this.ort = ort; this.raum = raum; this.sende(false); }
  /** Name, Bild oder Zahlen des Profils haben sich geändert. */
  karteNeu(): void { this.sende(false); }
  einladen(code: string, raum: string): void { this.roh({ t: "fr-laden", an: code, raum }); }

  // ---------------- Verbindung ----------------

  /** Änderungen kurz sammeln, dann den ganzen Stand schicken. */
  private sende(melden = true): void {
    if (melden) this.melde({ art: "stand" });
    clearTimeout(this.sendeT);
    this.sendeT = window.setTimeout(() => {
      const a = this.liste.value;
      this.roh({ t: "fr-stand", v: PROTOCOL_VERSION, stand: { geheim: a.geheim, karte: this.karte(), ort: this.ort, raum: this.raum, sichtbar: a.sichtbar, anfragen: a.anfragen, freunde: a.freunde.map((f) => f.code), offen: a.offen.map((f) => f.code), zu: a.zu } });
    }, 120);
  }
  private roh(m: FreundMsg): void { if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(m)); }

  private setze(v: Verbindung): void { if (v === this.verbindung) return; this.verbindung = v; this.melde({ art: "stand" }); }

  private verbinde(): void {
    if (this.ws || this.timer || !this.liste.value.geheim || document.hidden || this.verbindung === "fenster" || this.verbindung === "alt" || !hasWebSocket()) return;
    const url = koopServerUrl();
    this.setze("verbinden");
    // Erst wecken: Die Gesundheitsseite antwortet, sobald der Server da ist
    this.timer = window.setTimeout(() => this.nochmal(), 75_000);
    const dies = this.timer;
    fetch(healthUrl(url), { mode: "no-cors", cache: "no-store" }).then(() => { if (this.timer !== dies) return; clearTimeout(dies); this.timer = 0; this.oeffne(url); }, () => { if (this.timer === dies) this.nochmal(); });
  }

  private oeffne(url: string): void {
    let ws: WebSocket;
    try { ws = new WebSocket(url); } catch { this.nochmal(); return; }
    this.ws = ws;
    ws.onopen = () => { if (this.ws === ws) this.sende(false); };
    ws.onmessage = (ev) => { if (this.ws === ws && typeof ev.data === "string") this.empfange(ev.data); };
    ws.onclose = (ev) => {
      if (this.ws !== ws) return;
      this.ws = null;
      this.status.clear();
      if (ev.code === 4000) this.setze("fenster");
      else if (this.verbindung !== "alt") this.nochmal();
    };
  }

  private nochmal(): void {
    clearTimeout(this.timer);
    this.timer = 0;
    this.setze("aus");
    if (document.hidden) return;
    this.timer = window.setTimeout(() => { this.timer = 0; this.verbinde(); }, WARTEN[Math.min(this.versuch++, WARTEN.length - 1)] * 1000);
  }

  private trenne(v: Verbindung): void {
    clearTimeout(this.timer);
    this.timer = 0;
    const ws = this.ws;
    this.ws = null;
    this.status.clear();
    if (ws) { ws.onclose = ws.onmessage = null; try { ws.close(1000); } catch { /* schon zu */ } }
    if (this.verbindung !== "fenster") this.setze(v);
  }

  private empfange(text: string): void {
    let m: ServerMsg;
    try { m = JSON.parse(text) as ServerMsg; } catch { return; }
    if (m.t === "fr-bild") {
      this.versuch = 0;
      this.status = new Map(m.bild.freunde.map((f) => [f.code, { status: f.status, raum: f.raum }]));
      const x: Aenderung = this.liste.abgleich(m.bild);
      this.verbindung = "an";
      if (x.angenommen.length || m.bild.weg.length) this.sende(false);
      this.melde({ art: "stand" });
      for (const f of x.angenommen) this.melde({ art: "angenommen", name: f.name, bild: f.bild });
      for (const f of x.anfragen) this.melde({ art: "anfrage", name: f.name, bild: f.bild });
    } else if (m.t === "fr-einladung") {
      if (!this.liste.freund(m.einladung.von)) return;
      this.laden.set(m.einladung.von, { ...m.einladung, um: Date.now() });
      this.melde({ art: "stand" });
      this.melde({ art: "einladung", einladung: m.einladung });
    } else if (m.t === "fr-geladen") this.melde({ art: "geladen", code: m.an, ok: m.ok });
    else if (m.t === "fail" && m.grund === "version") { this.verbindung = "alt"; this.trenne("alt"); this.melde({ art: "stand" }); }
  }
}

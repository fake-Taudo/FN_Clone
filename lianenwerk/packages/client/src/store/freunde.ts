// Freundesliste auf dem Gerät (ohne Konto): Geheimnis, Freunde, eigene und eingegangene Anfragen. Reine Datenregeln, damit Tests sie prüfen können.
import { FREUNDE_MAX, OFFEN_MAX, ZU_MAX, codeZu, freundCode, istFreundCode, istGeheim, type FreundBild, type FreundKarte } from "@sim/net/freunde";
import { ortsdatum } from "./profile";
import type { Store } from "./storage";

export const FREUNDE_KEY = "freunde", FREUNDE_VERSION = 1;
const EINGANG_MAX = 30;

export interface Freund extends FreundKarte {
  code: string;
  /** Freunde seit und zuletzt gesehen (Ortsdatum, leer = noch nie). */
  seit: string;
  zuletzt: string;
}
export type Anfrage = FreundKarte & { code: string };
export interface FreundeAblage {
  schemaVersion: number;
  geheim: string;
  /** Code auf der Freunde-Seite zeigen (sonst Punkte, etwa beim Zuschauen). */
  codeZeigen: boolean;
  sichtbar: boolean;
  anfragen: boolean;
  freunde: Freund[];
  /** Eigene Anfragen ohne Antwort. */
  offen: { code: string; seit: string }[];
  eingang: Anfrage[];
  zu: string[];
}
export type HinzuErgebnis = "gesendet" | "angenommen" | "code" | "selbst" | "schon" | "laeuft" | "voll";

export function neuesGeheim(): string {
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
}
const leer = (): FreundeAblage => ({ schemaVersion: FREUNDE_VERSION, geheim: "", codeZeigen: true, sichtbar: true, anfragen: true, freunde: [], offen: [], eingang: [], zu: [] });

const zahl = (x: unknown, min: number): number => (typeof x === "number" && Number.isFinite(x) ? Math.max(min, Math.floor(x)) : min);
const karte = (x: Record<string, unknown>): FreundKarte => ({ name: typeof x.name === "string" && x.name ? x.name.slice(0, 20) : "Affenfreund", bild: /^H\d\d$/.test(String(x.bild)) ? String(x.bild) : "H01", stufe: zahl(x.stufe, 1), medaillen: zahl(x.medaillen, 0), siege: zahl(x.siege, 0) });
const tag = (x: unknown): string => (typeof x === "string" && /^\d{4}-\d\d-\d\d$/.test(x) ? x : "");

/** Gespeicherte Liste lesen; Unbekanntes fällt weg, jeder Code steht höchstens einmal da. */
export function liesFreunde(roh: unknown): FreundeAblage {
  const a = leer(), r = (roh && typeof roh === "object" ? roh : {}) as Record<string, unknown>;
  if (!istGeheim(r.geheim)) return a;
  a.geheim = r.geheim;
  for (const k of ["codeZeigen", "sichtbar", "anfragen"] as const) if (typeof r[k] === "boolean") a[k] = r[k] as boolean;
  const da = new Set([codeZu(a.geheim)]);
  const eintraege = (l: unknown): (Record<string, unknown> & { code: string })[] => (Array.isArray(l) ? l : []).filter((x) => { if (!x || typeof x !== "object" || !istFreundCode(x.code) || da.has(x.code)) return false; da.add(x.code); return true; });
  a.freunde = eintraege(r.freunde).slice(0, FREUNDE_MAX).map((x) => ({ code: x.code, ...karte(x), seit: tag(x.seit), zuletzt: tag(x.zuletzt) }));
  a.offen = eintraege(r.offen).slice(0, OFFEN_MAX).map((x) => ({ code: x.code, seit: tag(x.seit) }));
  a.eingang = eintraege(r.eingang).slice(0, EINGANG_MAX).map((x) => ({ code: x.code, ...karte(x) }));
  a.zu = [...new Set((Array.isArray(r.zu) ? r.zu : []).filter((x): x is string => istFreundCode(x) && !da.has(x)))].slice(-ZU_MAX);
  return a;
}

/** Was sich durch eine Antwort des Servers geändert hat (für Hinweise). */
export interface Aenderung { angenommen: Freund[]; anfragen: Anfrage[]; geaendert: boolean }

export class FreundeListe {
  private a: FreundeAblage;
  private eigener = "";
  constructor(private store: Store, private heute: () => string = () => ortsdatum(new Date())) { this.a = leer(); this.lade(); }
  /** Neu aus dem Speicher lesen (Start, Import, alles gelöscht). */
  lade(): void { this.a = liesFreunde(this.store.read(FREUNDE_KEY)); this.eigener = this.a.geheim ? codeZu(this.a.geheim) : ""; }
  get value(): Readonly<FreundeAblage> { return this.a; }
  /** Eigener Freundschaftscode; leer, solange die Freunde-Seite nie offen war. */
  get code(): string { return this.eigener; }
  freund(code: string): Freund | undefined { return this.a.freunde.find((f) => f.code === code); }

  private setze(x: Partial<FreundeAblage>): void { this.a = { ...this.a, ...x }; this.store.write(FREUNDE_KEY, this.a); }
  /** Legt beim ersten Mal das Geheimnis an. */
  anlegen(): void { if (!this.a.geheim) { this.setze({ geheim: neuesGeheim() }); this.eigener = codeZu(this.a.geheim); } }
  schalte(k: "codeZeigen" | "sichtbar" | "anfragen", an: boolean): void { this.setze({ [k]: an }); }

  private neu(k: Anfrage): Freund { const { code, name, bild, stufe, medaillen, siege } = k; return { code, name, bild, stufe, medaillen, siege, seit: this.heute(), zuletzt: this.heute() }; }

  hinzufuegen(eingabe: string): HinzuErgebnis {
    const code = freundCode(eingabe);
    if (!istFreundCode(code)) return "code";
    if (code === this.eigener) return "selbst";
    if (this.freund(code)) return "schon";
    if (this.a.freunde.length + this.a.offen.length >= FREUNDE_MAX) return "voll";
    if (this.a.eingang.some((x) => x.code === code)) { this.annehmen(code); return "angenommen"; }
    if (this.a.offen.some((x) => x.code === code)) return "laeuft";
    if (this.a.offen.length >= OFFEN_MAX) return "voll";
    this.setze({ offen: [...this.a.offen, { code, seit: this.heute() }], zu: this.a.zu.filter((x) => x !== code) });
    return "gesendet";
  }
  annehmen(code: string): boolean {
    const x = this.a.eingang.find((e) => e.code === code);
    if (!x || this.a.freunde.length >= FREUNDE_MAX) return false;
    this.setze({ eingang: this.a.eingang.filter((e) => e !== x), freunde: [...this.a.freunde, this.neu(x)] });
    return true;
  }
  /** Ablehnen: Von diesem Code kommt keine Anfrage mehr an, bis man ihn selbst hinzufügt. */
  ablehnen(code: string): void { this.setze({ eingang: this.a.eingang.filter((e) => e.code !== code), zu: [...this.a.zu.filter((x) => x !== code), code].slice(-ZU_MAX) }); }
  zurueckziehen(code: string): void { this.setze({ offen: this.a.offen.filter((e) => e.code !== code) }); }
  entfernen(code: string): void { this.setze({ freunde: this.a.freunde.filter((e) => e.code !== code) }); }

  /** Antwort des Servers übernehmen. */
  abgleich(b: FreundBild): Aenderung {
    const angenommen: Freund[] = [], heute = this.heute(), weg = new Set(b.weg);
    let { freunde, offen, eingang } = this.a;
    const stand = new Map(b.freunde.map((f) => [f.code, f]));
    freunde = freunde.filter((f) => !weg.has(f.code)).map((f) => { const s = stand.get(f.code); return s?.karte ? { ...f, ...karte({ ...s.karte }), zuletzt: heute } : f; });
    for (const n of b.neu) {
      if (!offen.some((o) => o.code === n.code) || freunde.some((f) => f.code === n.code) || freunde.length >= FREUNDE_MAX) continue;
      const f = this.neu({ code: n.code, ...karte({ ...n.karte }) });
      freunde = [...freunde, f];
      angenommen.push(f);
    }
    offen = offen.filter((o) => !weg.has(o.code) && !freunde.some((f) => f.code === o.code));
    const neue: Anfrage[] = [];
    for (const x of b.anfragen) {
      const k: Anfrage = { code: x.code, ...karte({ ...x.karte }) }, i = eingang.findIndex((e) => e.code === x.code);
      if (i < 0 && eingang.length < EINGANG_MAX && !freunde.some((f) => f.code === x.code)) { eingang = [...eingang, k]; neue.push(k); }
      else if (i >= 0) eingang = eingang.map((e, j) => (j === i ? k : e));
    }
    eingang = eingang.filter((e) => !freunde.some((f) => f.code === e.code));
    const geaendert = JSON.stringify([freunde, offen, eingang]) !== JSON.stringify([this.a.freunde, this.a.offen, this.a.eingang]);
    if (geaendert) this.setze({ freunde, offen, eingang });
    return { angenommen, anfragen: neue, geaendert };
  }
}

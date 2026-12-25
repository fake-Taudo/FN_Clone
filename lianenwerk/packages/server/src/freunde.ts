// Freunde (ohne Konto): Der Server kennt nur, wer gerade verbunden ist, und vergisst alles beim Trennen.
// Jedes Gerät schickt seine ganze Liste (FreundStand). Freunde sind zwei Geräte, die sich gegenseitig auf der Liste haben.
import { cleanName } from "@sim/net/names";
import {
  FREUNDE_MAX, OFFEN_MAX, ZU_MAX, codeZu, istFreundCode, istGeheim,
  type Einladung, type FreundBild, type FreundKarte, type FreundOrt, type FreundStand,
} from "@sim/net/freunde";
import type { FreundMsg, ServerMsg } from "@sim/net/protocol";
import type { Conn } from "./room";

/** Nachrichten je Sekunde und Gerät; die Stände sind klein, kommen aber nur bei Änderungen. */
const JE_SEKUNDE = 4, VORRAT = 12;
/** Frühestens nach so vielen Millisekunden darf dieselbe Person noch einmal eingeladen werden. */
const LADEN_PAUSE = 8000;

interface Da {
  code: string;
  conn: Conn;
  karte: FreundKarte;
  ort: FreundOrt;
  raum: string | null;
  sichtbar: boolean;
  anfragen: boolean;
  freunde: Set<string>;
  offen: Set<string>;
  zu: Set<string>;
  /** Zuletzt geschicktes Bild: Gleiches wird nicht noch einmal geschickt. */
  letztes: string;
  geladen: Map<string, number>;
}

/** Einladbarer Raum: Karte und Spielart für die Nachricht, null = gibt es nicht, läuft schon oder ist voll. */
export type RaumInfo = (code: string) => { karte: string; art: string } | null;

const menge = (l: unknown, max: number, ohne: string): Set<string> => new Set((Array.isArray(l) ? l : []).filter((x): x is string => istFreundCode(x) && x !== ohne).slice(0, max));
const zahl = (x: unknown, max: number): number => (typeof x === "number" && Number.isFinite(x) ? Math.min(max, Math.max(0, Math.floor(x))) : 0);

export class Freunde {
  private da = new Map<string, Da>();
  /** Wer steht bei wem auf einer Liste (Code → Geräte, die ihn kennen). */
  private kennt = new Map<string, Set<Da>>();

  constructor(private raum: RaumInfo, private max = 2000) {}

  get anzahl(): number { return this.da.size; }

  /** Neue Verbindung, die nur Freunde betrifft. Die erste Nachricht ist der Stand. */
  verbinden(conn: Conn, uhr: () => number): { message(m: FreundMsg): boolean; close(): void } {
    let ich: Da | null = null, vorrat = VORRAT, um = uhr();
    return {
      message: (m) => {
        const now = uhr();
        vorrat = Math.min(VORRAT, vorrat + ((now - um) / 1000) * JE_SEKUNDE); um = now;
        if (vorrat < 1) return false;
        vorrat -= 1;
        if (m.t === "fr-stand") {
          if (!istGeheim(m.stand.geheim)) return false;
          const neu = this.stand(ich, conn, m.stand);
          if (!neu) { conn.close(1013, "Zu viele Verbindungen"); return true; }
          ich = neu;
          return true;
        }
        if (!ich || this.da.get(ich.code) !== ich) return true;
        this.laden(ich, m.an, m.raum, now);
        return true;
      },
      close: () => { if (ich) this.weg(ich); },
    };
  }

  private stand(alt: Da | null, conn: Conn, s: FreundStand): Da | null {
    const code = codeZu(s.geheim), k = s.karte, d: Da = alt?.code === code ? alt : { code, conn, letztes: "", geladen: new Map() } as unknown as Da;
    if (alt && alt !== d) this.weg(alt);
    const vorher = this.da.get(code);
    if (!vorher && this.da.size >= this.max) return null;
    // Dasselbe Gerät in einem zweiten Fenster: Das neue zählt
    if (vorher && vorher !== d) { this.weg(vorher, true); vorher.conn.close(4000, "Neues Fenster"); }
    const betroffen = d.freunde ? this.umfeld(d) : new Set<Da>();
    this.vergessen(d);
    d.karte = { name: cleanName(k?.name), bild: /^H\d\d$/.test(String(k?.bild)) ? k.bild : "H01", stufe: Math.max(1, zahl(k?.stufe, 999)), medaillen: zahl(k?.medaillen, 9999), siege: zahl(k?.siege, 1e6) };
    d.ort = s.ort === "spiel" || s.ort === "koop" ? s.ort : "menue";
    d.raum = typeof s.raum === "string" ? s.raum : null;
    d.sichtbar = s.sichtbar !== false;
    d.anfragen = s.anfragen !== false;
    d.freunde = menge(s.freunde, FREUNDE_MAX, code);
    d.offen = menge(s.offen, OFFEN_MAX, code);
    d.zu = menge(s.zu, ZU_MAX, code);
    this.da.set(code, d);
    for (const c of [...d.freunde, ...d.offen]) { let l = this.kennt.get(c); if (!l) this.kennt.set(c, (l = new Set())); l.add(d); }
    d.letztes = "";
    this.zeige(d);
    for (const x of new Set([...betroffen, ...this.umfeld(d)])) if (x !== d) this.zeige(x);
    return d;
  }

  /** Alle Verbundenen, deren Bild von diesem Gerät abhängt. */
  private umfeld(d: Da): Set<Da> {
    const l = new Set(this.kennt.get(d.code));
    for (const c of [...d.freunde, ...d.offen, ...d.zu]) { const x = this.da.get(c); if (x) l.add(x); }
    return l;
  }

  private vergessen(d: Da): void {
    for (const c of [...(d.freunde ?? []), ...(d.offen ?? [])]) { const l = this.kennt.get(c); l?.delete(d); if (l && !l.size) this.kennt.delete(c); }
  }

  private weg(d: Da, still = false): void {
    if (this.da.get(d.code) !== d) return;
    const l = this.umfeld(d);
    this.da.delete(d.code);
    this.vergessen(d);
    if (!still) for (const x of l) if (x !== d) this.zeige(x);
  }

  bild(d: Da): FreundBild {
    const b: FreundBild = { freunde: [], anfragen: [], neu: [], weg: [] };
    for (const code of d.freunde) {
      const x = this.da.get(code);
      if (!x) { b.freunde.push({ code, status: "offline" }); continue; }
      // Auf der anderen Seite gelöscht oder abgelehnt
      if (!x.freunde.has(d.code) && !x.offen.has(d.code)) { b.weg.push(code); continue; }
      const raum = x.sichtbar && x.raum && this.raum(x.raum) ? x.raum : undefined;
      b.freunde.push({ code, status: x.sichtbar ? x.ort : "versteckt", karte: x.karte, ...(raum ? { raum } : {}) });
    }
    for (const code of d.offen) {
      const x = this.da.get(code);
      if (!x) continue;
      if (x.freunde.has(d.code) || x.offen.has(d.code)) b.neu.push({ code, karte: x.karte });
      else if (x.zu.has(d.code)) b.weg.push(code);
    }
    if (d.anfragen) for (const x of this.kennt.get(d.code) ?? []) {
      if (x.offen.has(d.code) && !d.freunde.has(x.code) && !d.offen.has(x.code) && !d.zu.has(x.code)) b.anfragen.push({ code: x.code, karte: x.karte });
    }
    return b;
  }

  private zeige(d: Da): void {
    const s = JSON.stringify({ t: "fr-bild", bild: this.bild(d) } satisfies ServerMsg);
    if (s === d.letztes) return;
    d.letztes = s;
    d.conn.send(s);
  }

  /** Einladung in den eigenen Raum: nur an Freunde, die gerade da sind. */
  private laden(d: Da, an: string, raum: string, now: number): void {
    const x = this.da.get(an), r = this.raum(raum), freund = !!x && d.freunde.has(an) && x.freunde.has(d.code);
    const ok = freund && !!r && now - (d.geladen.get(an) ?? -LADEN_PAUSE) >= LADEN_PAUSE;
    if (ok) {
      d.geladen.set(an, now);
      const e: Einladung = { von: d.code, name: d.karte.name, bild: d.karte.bild, raum, karte: r!.karte, art: r!.art };
      x!.conn.send(JSON.stringify({ t: "fr-einladung", einladung: e } satisfies ServerMsg));
    }
    d.conn.send(JSON.stringify({ t: "fr-geladen", an, ok } satisfies ServerMsg));
  }
}

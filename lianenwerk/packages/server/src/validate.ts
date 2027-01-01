// Prüft eingehende Nachrichten auf Form und Typen, bevor sie die Simulation erreichen (12.4).
// Inhaltliche Regeln (Besitz, Kerne, Bauplatz) prüft die Simulation selbst.
import type { Command } from "@sim/game";
import { istTeilung } from "@sim/bereiche";
import { saubereWissen } from "@sim/wissen";
import { sauberesLager } from "@sim/kraefte";
import { MARK_KINDS, type ClientMsg, type Mitbringsel, type SpielerKarte } from "@sim/net/protocol";

const TARGETS = new Set(["erster", "letzter", "staerkster", "naechster", "manuell", "vorn", "nah", "verstreut", "tauchen", "kreis", "acht", "mitte", "verfolgen", "elite"]);
const PATHS = new Set(["A", "B", "C"]);

const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const int = (v: unknown): v is number => num(v) && Number.isInteger(v);
const str = (v: unknown, max = 64): v is string => typeof v === "string" && v.length <= max;
const optNum = (v: unknown) => v === undefined || num(v);

/** Gültiger Spielbefehl? `p` setzt der Server selbst. Debug-Befehle gibt es im Koop nicht. */
export function validCommand(raw: unknown): Command | null {
  if (!raw || typeof raw !== "object") return null;
  const c = raw as Record<string, unknown>;
  switch (c.c) {
    case "place": return str(c.tower, 8) && num(c.x) && num(c.y) ? { c: "place", p: "", tower: c.tower, x: c.x, y: c.y } : null;
    case "upgrade": return int(c.id) && PATHS.has(c.path as string) ? { c: "upgrade", p: "", id: c.id, path: c.path as "A" } : null;
    case "sell": return int(c.id) ? { c: "sell", p: "", id: c.id } : null;
    case "target":
      return int(c.id) && TARGETS.has(c.mode as string) && optNum(c.x) && optNum(c.y)
        ? { c: "target", p: "", id: c.id, mode: c.mode as "erster", x: c.x as number | undefined, y: c.y as number | undefined } : null;
    case "ability": return int(c.id) && optNum(c.x) && optNum(c.y) ? { c: "ability", p: "", id: c.id, x: c.x as number | undefined, y: c.y as number | undefined, ...(c.nr === 1 ? { nr: 1 } : {}) } : null;
    case "heldStufe": return int(c.id) ? { c: "heldStufe", p: "", id: c.id } : null;
    case "clear": return str(c.obstacle, 16) ? { c: "clear", p: "", obstacle: c.obstacle } : null;
    case "presse": return { c: "presse", p: "" };
    case "start": return { c: "start", p: "" };
    case "auto": return typeof c.on === "boolean" ? { c: "auto", p: "", on: c.on } : null;
    case "share": return int(c.id) && typeof c.on === "boolean" ? { c: "share", p: "", id: c.id, on: c.on } : null;
    case "transfer": return str(c.to, 4) && num(c.n) ? { c: "transfer", p: "", to: c.to, n: c.n } : null;
    case "adopt": return int(c.id) ? { c: "adopt", p: "", id: c.id } : null;
    case "collectPickups": return Array.isArray(c.ids) && c.ids.length <= 64 && c.ids.every(int) ? { c: "collectPickups", p: "", ids: c.ids as number[] } : null;
    case "collectBankSack": return int(c.id) ? { c: "collectBankSack", p: "", id: c.id } : null;
    case "kraft": return str(c.kraft, 16) && optNum(c.x) && optNum(c.y) ? { c: "kraft", p: "", kraft: c.kraft, x: c.x as number | undefined, y: c.y as number | undefined } : null;
    case "aktion": return str(c.id, 16) && optNum(c.x) && optNum(c.y) ? { c: "aktion", p: "", id: c.id, x: c.x as number | undefined, y: c.y as number | undefined } : null;
    case "einzahlen": return int(c.id) && (c.n === undefined || num(c.n)) ? { c: "einzahlen", p: "", id: c.id, n: c.n as number | undefined } : null;
    default: return null;
  }
}

/** Was ein Spieler an Freischaltungen mitbringt; Unbekanntes fällt weg. */
export function mitbringsel(m: Mitbringsel): Required<Mitbringsel> {
  return { towers: m.towers.slice(0, 64), wissen: saubereWissen(m.wissen), kraefte: sauberesLager(m.kraefte) };
}

const zahl = (x: unknown, max: number): number => (num(x) ? Math.min(max, Math.max(0, Math.floor(x))) : 0);
/** Angaben zu einem Spieler, wie sie die anderen sehen: Held, Stufe, Medaillen, Siege. Unsinn wird durch Anfangswerte ersetzt. */
export function spielerKarte(raw: unknown): SpielerKarte {
  const k = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return { bild: /^H\d\d$/.test(String(k.bild)) ? String(k.bild) : "H01", stufe: Math.max(1, zahl(k.stufe, 999)), medaillen: zahl(k.medaillen, 9999), siege: zahl(k.siege, 1e6) };
}

/** Grobe Formprüfung aller Nachrichten vom Browser. */
export function validMessage(raw: unknown): ClientMsg | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const m = raw as Record<string, unknown>;
  const towers = (v: unknown) => Array.isArray(v) && v.length <= 64 && v.every((x) => str(x, 8));
  const settings = (v: unknown, partial: boolean) => {
    if (!v || typeof v !== "object") return false;
    const s = v as Record<string, unknown>;
    const ok = (k: string, f: (x: unknown) => boolean) => (partial && s[k] === undefined) || f(s[k]);
    return ok("map", (x) => str(x, 8)) && ok("mode", (x) => str(x, 16)) && ok("beute", (x) => x === "verursacher" || x === "geteilt") && (s.art === undefined || str(s.art, 24)) && (s.teilung === undefined || istTeilung(s.teilung));
  };
  switch (m.t) {
    case "quick": return int(m.v) && str(m.name, 64) && towers(m.towers) && settings(m.settings, false) && ["egal", "mittel", "lang", "tag"].includes(m.wunsch as string) ? (m as ClientMsg) : null;
    case "fr-stand": return int(m.v) && !!m.stand && typeof m.stand === "object" && !Array.isArray(m.stand) ? (m as ClientMsg) : null;
    case "fr-laden": return str(m.an, 16) && str(m.raum, 8) ? (m as ClientMsg) : null;
    case "create": return int(m.v) && str(m.name, 64) && towers(m.towers) && settings(m.settings, false) ? (m as ClientMsg) : null;
    case "join": return int(m.v) && str(m.code, 200) && str(m.name, 64) && towers(m.towers) ? (m as ClientMsg) : null;
    case "rejoin": return int(m.v) && str(m.code, 200) && str(m.token, 64) ? (m as ClientMsg) : null;
    case "cmd": return int(m.s) && m.s >= 0 && !!m.cmd && typeof m.cmd === "object" ? (m as ClientMsg) : null;
    case "settings": return settings(m.settings, true) ? (m as ClientMsg) : null;
    case "kick": return str(m.id, 4) ? (m as ClientMsg) : null;
    case "ich": return towers(m.towers) ? (m as ClientMsg) : null;
    case "plaetze": return int(m.n) ? (m as ClientMsg) : null;
    case "ready": case "pause": case "offen": return typeof m.on === "boolean" ? (m as ClientMsg) : null;
    case "speed": return int(m.n) ? (m as ClientMsg) : null;
    case "chat": case "emote": return int(m.i) ? (m as ClientMsg) : null;
    case "mark": return num(m.x) && num(m.y) && MARK_KINDS.includes(m.kind as never) ? (m as ClientMsg) : null;
    case "pong": return num(m.ts) ? (m as ClientMsg) : null;
    case "again": case "lobby": case "giveup": case "leave": return m as ClientMsg;
    default: return null;
  }
}

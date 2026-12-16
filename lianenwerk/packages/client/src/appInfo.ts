// Version und Betreiberangaben (17.4). Die Angaben trägt der Betreiber in lianenwerk/config.json ein.
import config from "../../../config.json";

export const APP_VERSION: string = typeof __APP_VERSION__ === "string" ? __APP_VERSION__ : "dev";

export interface Operator { name: string; anschrift: string; kontakt: string }

export const OPERATOR: Operator = {
  name: String(config.BETREIBER_NAME || "").trim(),
  anschrift: String(config.BETREIBER_ANSCHRIFT || "").trim(),
  kontakt: String(config.BETREIBER_KONTAKT || "").trim(),
};

/** Text, der erscheint, solange eine Angabe fehlt. */
export const OPEN_FIELD = "Vom Betreiber auszufüllen";

/** Adresse des Koop-Servers (12.4). Auf localhost der lokale Entwicklungsserver, mit ?server=… frei wählbar. */
export function koopServerUrl(loc: Pick<Location, "hostname" | "search"> = location): string {
  const q = new URLSearchParams(loc.search).get("server");
  if (q && /^wss?:\/\/[^\s]+$/.test(q)) return q;
  if (loc.hostname === "localhost" || loc.hostname === "127.0.0.1") return `ws://${loc.hostname}:8787/ws`;
  return String((config as { KOOP_SERVER?: string }).KOOP_SERVER || "wss://lianenwerk-koop.onrender.com/ws");
}

/** Gesundheitsseite zum Server: ws→http, wss→https, Pfad /health. */
export function healthUrl(ws: string): string {
  const u = new URL(ws);
  u.protocol = u.protocol === "wss:" ? "https:" : "http:";
  u.pathname = "/health";
  u.search = "";
  return u.toString();
}

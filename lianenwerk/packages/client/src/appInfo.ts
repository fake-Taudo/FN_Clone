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

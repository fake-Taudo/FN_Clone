// Koop-Protokoll (Kapitel 12): Nachrichten zwischen Browser und Server, Grenzen, Spielerfarben, Schnell-Chat.
// Steuer-Nachrichten sind JSON-Text, Snapshots binär (siehe snapcodec.ts). Keine Konten, keine personenbezogenen Daten:
// Der Server kennt nur den Spielernamen, die freigeschalteten Türme und die Befehle im Raum.
import type { Command, CommandResult, PlayerInfo } from "../game";
import type { MatchReport } from "../report";
import type { Teilung } from "../bereiche";
import type { SchnellWahl } from "../spielarten";
import type { Einladung, FreundBild, FreundKarte, FreundStand } from "./freunde";

/** 3: Bananenplantage (Teil 3) mit eigenem Abschnitt im Snapshot. 4: Helden (zweite Abklingzeit, Aufstiege). 6: Schnelles Spiel, Tagesaufgabe, Freunde. 7: Neue Ballons, Luftschiffe und Bosse. 8: Neue Lobby (Baubereiche, Plätze, öffentlich, Start wenn alle bereit sind). 9: Affenwissen und Kräfte. */
export const PROTOCOL_VERSION = 10;
export const MAX_PLAYERS = 4;
/** Allein startet keine Koop-Partie; so viele Plätze bleiben auch immer offen. */
export const MIN_PLAYERS = 2;
/** 12.4: Befehle pro Sekunde und Spieler, danach wird verworfen. */
export const CMD_PER_SECOND = 20;
/** 12.4: Nach so vielen ungültigen Nachrichten wird die Verbindung getrennt. */
export const INVALID_LIMIT = 100;
/** 3.2: So lange hält der Raum die Türme eines getrennten Spielers. */
export const HOLD_SECONDS = 120;
/** 3.2: Raum ohne verbundene Spieler wird nach 30 Minuten gelöscht. */
export const ROOM_IDLE_SECONDS = 30 * 60;
export const SNAPSHOT_HZ = 20;
/** Sind alle bereit, geht es nach so vielen Sekunden los. */
export const BEREIT_START = 3;
/** Öffentliche Räume warten nicht ewig: So viele Sekunden nach dem zweiten Spieler (Schnelles Spiel) oder dem ersten „Bereit!“ geht es los, ist der Raum voll, schneller. */
export const OFFEN_START = 25, OFFEN_KURZ = 5;
/** Ab dieser Latenz zeigt das HUD ein Warnsymbol (12.4). */
export const PING_WARN_MS = 250;
export const NAME_MAX = 12;

/** 6 Zeichen, Großbuchstaben und Ziffern ohne I, O, 0, 1 (12.1). */
export const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const CODE_LENGTH = 6;

/** Eingabe säubern: groß, ohne Leer- und Trennzeichen; erlaubt auch ganze Einladungslinks. */
export function normalizeCode(input: string): string {
  let s = String(input || "").trim();
  const m = /[?&]raum=([A-Za-z0-9]+)/.exec(s);
  if (m) s = m[1];
  return s.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, CODE_LENGTH);
}

export function isRoomCode(s: string): boolean {
  if (s.length !== CODE_LENGTH) return false;
  for (const ch of s) if (!CODE_CHARS.includes(ch)) return false;
  return true;
}

export type PlayerShape = "kreis" | "quadrat" | "dreieck" | "stern";

/** Vier Farben plus Formen; in der Lobby und auf der Karte steht dazu P1 bis P4. */
export const PLAYER_LOOKS: { farbe: string; form: PlayerShape; name: string }[] = [
  { farbe: "#F2452B", form: "kreis", name: "Rot" },
  { farbe: "#2B84F5", form: "quadrat", name: "Blau" },
  { farbe: "#FFC91F", form: "dreieck", name: "Gelb" },
  { farbe: "#27B824", form: "stern", name: "Grün" },
];

/** 12.3: Schnell-Chat statt freiem Text (Schutz für Kinder, keine Moderation nötig). */
export const QUICK_CHAT: string[] = [
  "Wir brauchen mehr Erkennung!",
  "Ich brauche Bananen!",
  "Danke!",
  "Boss kommt!",
  "Gut gemacht!",
  "Warte kurz.",
  "Ich baue hier.",
  "Flieger im Anmarsch!",
  "Getarnte kommen!",
  "Ich rüste auf.",
  "Wer hat Bananen übrig?",
  "Bereit!",
  "Achtung, Landung!",
  "Schick mir Hilfe hierher!",
  "Ich räume das Hindernis weg.",
  "Super Team!",
];

/** 12.3: acht Affen-Gesichter. */
export const EMOTES: { id: string; name: string }[] = [
  { id: "lachen", name: "Lachen" },
  { id: "staunen", name: "Staunen" },
  { id: "jubel", name: "Jubel" },
  { id: "traurig", name: "Traurig" },
  { id: "grummel", name: "Grummeln" },
  { id: "cool", name: "Cool" },
  { id: "gruebeln", name: "Grübeln" },
  { id: "herz", name: "Herz" },
];

export type MarkKind = "achtung" | "bauen" | "hilfe";
export const MARK_KINDS: MarkKind[] = ["achtung", "bauen", "hilfe"];
export const MARK_TEXT: Record<MarkKind, string> = { achtung: "Achtung", bauen: "Hier bauen", hilfe: "Hilfe" };
/** So lange bleibt ein Ping-Marker sichtbar (12.3). */
export const MARK_SECONDS = 3;

export type Beute = "verursacher" | "geteilt";

/** `art` = Spielart (fehlt = Standard der Schwierigkeit), `teilung` = wer wo bauen darf (fehlt = alle überall). */
export interface RoomSettings { map: string; mode: string; beute: Beute; art?: string; teilung?: Teilung }

/** Was die anderen in der Lobby von einem Spieler sehen. */
export type SpielerKarte = Omit<FreundKarte, "name" | "avatar" | "banner" | "profil">;

export type PlayerStatus = "da" | "getrennt" | "weg";

export interface LobbyPlayer {
  id: string;
  name: string;
  /** 0–3: Farbe und Form aus PLAYER_LOOKS. */
  slot: number;
  host: boolean;
  ready: boolean;
  /** Latenz in ms (0 = noch unbekannt). */
  ping: number;
  status: PlayerStatus;
  /** Sekunden bis die Türme herrenlos werden (nur bei „getrennt“). */
  hold?: number;
  karte: SpielerKarte;
}

export interface RoomView {
  code: string;
  phase: "lobby" | "spiel" | "ende";
  players: LobbyPlayer[];
  settings: RoomSettings;
  paused: boolean;
  speed: number;
  /** Offene Plätze (2–4); der Host kann freie schließen. */
  plaetze: number;
  /** Öffentlicher Raum: Andere können über „Schnelles Spiel“ ohne Code dazukommen. */
  offen?: boolean;
  /** Sekunden bis zum Start (alle bereit, oder ein öffentlicher Raum hat lange genug gewartet). */
  startIn?: number;
}

/** Was der Client zum Start braucht (ohne Freischaltlisten der Mitspieler). */
export interface StartInfo { mapId: string; modeId: string; artId?: string; runSeed: number; beute: Beute; teilung?: Teilung; players: PlayerInfo[] }

/** Was ein Spieler an Freischaltungen mitbringt: Türme, eingeschaltetes Affenwissen, Vorrat an Kräften. */
export interface Mitbringsel { towers: string[]; wissen?: string[]; kraefte?: Record<string, number> }

export type FailReason = "code" | "voll" | "laeuft" | "version" | "limit" | "raum" | "token" | "format";

/** Befehle, die nur der Host geben darf (12.2). */
export const HOST_COMMANDS: ReadonlySet<Command["c"]> = new Set(["start", "auto", "adopt"]);

/** Nachrichten der Freunde-Verbindung (eigene Verbindung neben der des Raums). */
export type FreundMsg =
  | { t: "fr-stand"; v: number; stand: FreundStand }
  | { t: "fr-laden"; an: string; raum: string };

export type ClientMsg =
  | FreundMsg
  | { t: "create"; v: number; name: string; karte?: SpielerKarte; settings: RoomSettings } & Mitbringsel
  | { t: "join"; v: number; code: string; name: string; karte?: SpielerKarte } & Mitbringsel
  /** Öffentlichen Raum suchen, der zum Wunsch passt, sonst einen mit diesen Einstellungen eröffnen. */
  | { t: "quick"; v: number; name: string; karte?: SpielerKarte; settings: RoomSettings; wunsch: SchnellWahl | "tag" } & Mitbringsel
  /** In der Lobby: Held gewechselt (dazu gehört die Liste der eigenen Türme). */
  | { t: "ich"; karte: SpielerKarte } & Mitbringsel
  | { t: "rejoin"; v: number; code: string; token: string }
  | { t: "cmd"; s: number; cmd: Command }
  | { t: "settings"; settings: Partial<RoomSettings> }
  | { t: "kick"; id: string }
  | { t: "ready"; on: boolean }
  /** Host: Zahl der offenen Plätze, Raum öffentlich oder nur mit Code. */
  | { t: "plaetze"; n: number }
  | { t: "offen"; on: boolean }
  | { t: "again" }
  /** Host gibt die Partie für alle auf (zählt als Niederlage). */
  | { t: "giveup" }
  | { t: "lobby" }
  | { t: "speed"; n: number }
  | { t: "pause"; on: boolean }
  | { t: "chat"; i: number }
  | { t: "emote"; i: number }
  | { t: "mark"; x: number; y: number; kind: MarkKind }
  | { t: "pong"; ts: number }
  | { t: "leave" };

export type ServerMsg =
  | { t: "welcome"; code: string; id: string; token: string }
  | { t: "fail"; grund: FailReason; text: string }
  | { t: "room"; room: RoomView }
  | { t: "start"; info: StartInfo }
  | { t: "res"; s: number; res: CommandResult }
  | { t: "chat"; from: string; i: number }
  | { t: "emote"; from: string; i: number }
  | { t: "mark"; from: string; x: number; y: number; kind: MarkKind }
  | { t: "ping"; ts: number }
  | { t: "end"; report: MatchReport }
  | { t: "notice"; text: string }
  | { t: "kicked"; text: string }
  | { t: "fr-bild"; bild: FreundBild }
  | { t: "fr-einladung"; einladung: Einladung }
  | { t: "fr-geladen"; an: string; ok: boolean };

export const FAIL_TEXT: Record<FailReason, string> = {
  code: "Diesen Raum gibt es nicht. Prüfe den Code.",
  voll: "Der Raum ist schon voll (4 Spieler).",
  laeuft: "In diesem Raum läuft schon eine Partie.",
  version: "Dein Spiel ist älter als der Server. Lade die Seite neu.",
  limit: "Gerade sind alle Räume belegt. Versuch es gleich noch mal.",
  raum: "Der Raum wurde geschlossen.",
  token: "Die Verbindung ließ sich nicht wiederherstellen.",
  format: "Unbekannte Nachricht.",
};

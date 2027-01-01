// Ereignisse (Treffer, Tod, Bau …) kompakt fürs Netz: je Art ein festes Feld-Schema.
// Die Tabelle ist über alle Ereignisarten typgeprüft: Kommt eine neue Art dazu, meldet TypeScript die Lücke.
import type { Content } from "../content";
import type { GameEvent } from "../game";
import { DAMAGE_TYPES, type DamageType, type PathId } from "../types";
import type { ByteReader, ByteWriter } from "./bytes";

/**
 * Feldtypen: u = ganze Zahl ≥ 0, c = Kommazahl (2 Stellen), s = Text, A = Schadensart, U = Ballon, Luftschiff oder Boss,
 * T = Turmart, P = Pfad, C = Liste von Kommazahlen. Ein „?“ hinten heißt: optional (oder null bei U).
 */
type F = "u" | "c" | "s" | "A" | "U" | "T" | "P" | "C" | "u?" | "c?" | "U?";
type Kind = GameEvent["k"];

const P = "c", ID = "u";
const XY: [string, F][] = [["x", P], ["y", P]];

export const EVENT_SCHEMA: { [K in Kind]: [string, F][] } = {
  spawn: [["id", ID], ["unit", "U"]],
  hit: [["id", ID], ...XY, ["art", "A"], ["amt", "c"], ["dx", "c"], ["dy", "c"]],
  pop: [["id", ID], ["unit", "U"], ["next", "U?"], ...XY, ["kerne", "u"], ["owner", "s"]],
  kill: [["id", ID], ["unit", "U"], ...XY],
  leak: [["id", ID], ["unit", "U"], ["leben", "c"]],
  immun: [["id", ID], ...XY, ["art", "A"]],
  schildBruch: [["id", ID], ["unit", "U"], ...XY],
  bossPuls: [["id", ID], ["unit", "U"], ...XY, ["r", "c"]],
  affengeld: [["n", "u"]],
  heal: [["id", ID], ...XY, ["from", "u?"]],
  freeze: [["id", ID], ...XY],
  shatter: [["id", ID], ...XY, ["tower", "u"]],
  rust: [["id", ID], ...XY],
  push: [["id", ID], ...XY, ["weite", "c"]],
  drop: [["id", ID], ["unit", "U"], ...XY, ["n", "u"]],
  phase: [["id", ID], ["unit", "U"], ["phase", "u"], ["name", "s"], ...XY],
  bossIn: [["id", ID], ["unit", "U"]],
  bossDown: [["id", ID], ["unit", "U"], ...XY],
  stun: [["tower", "u"], ["dauer", "c"], ["cause", "s"], ["from", "u"]],
  stunBlocked: [["tower", "u"]],
  shot: [["tower", "u"], ["angle", "c"]],
  zap: [["tower", "u"], ["art", "A"], ["pts", "C"]],
  arcs: [["tower", "u"], ["art", "A"], ["pts", "C"]],
  pulse: [["tower", "u"], ["r", "c"], ["art", "A"], ["x", "c?"], ["y", "c?"]],
  boom: [...XY, ["r", "c"], ["art", "A"]],
  blast: [["tower", "u"], ...XY, ["r", "c"], ["art", "A"]],
  kreisel: [["tower", "u"], ["n", "u"], ["r", "c"], ["dauer", "c"]],
  zoneGone: [...XY],
  place: [["tower", "u"], ["typ", "T"], ...XY, ["owner", "s"]],
  upgrade: [["tower", "u"], ["path", "P"], ["stufe", "u"]],
  sell: [["tower", "u"], ["typ", "T"], ...XY, ["kerne", "u"], ["owner", "s"]],
  ability: [["tower", "u"], ["name", "s"], ...XY, ["nr", "u?"]],
  clearStart: [["obstacle", "s"]],
  cleared: [["obstacle", "s"]],
  roundStart: [["round", "u"]],
  roundEnd: [["round", "u"]],
  portal: [["id", ID], ...XY, ["x2", "c"], ["y2", "c"]],
  karte: [["typ", "s"], ["state", "u"]],
  kran: [["id", ID], ...XY],
  transfer: [["from", "s"], ["to", "s"], ["n", "u"]],
  herrenlos: [["owner", "s"], ["n", "u"]],
  adopt: [["tower", "u"], ["owner", "s"]],
  kraft: [["owner", "s"], ["kraft", "s"], ...XY, ["dauer", "c"], ["id", "u"]],
  ernteZahlt: [["owner", "s"], ["n", "u"]],
  roboter: [["id", "u"], ...XY],
  schild: [["n", "u"]],
  sieg: [],
  niederlage: [],
  bossWarn: [["id", ID], ["unit", "U"], ["typ", "s"], ["towers", "C"], ["t", "c"]],
  // Teil 3 (am Ende, damit die Nummern der bisherigen Ereignisse gleich bleiben)
  banane: [["id", ID], ["tower", "u"], ...XY, ["wert", "u"], ["kiste", "u"]],
  ernte: [["id", ID], ["tower", "u"], ...XY, ["wert", "u"], ["kiste", "u"], ["art", "u"], ["owner", "s"], ["by", "s"]],
  reife: [["id", ID], ["tower", "u"], ...XY, ["stufe", "u"]],
  sack: [["tower", "u"], ...XY, ["n", "u"], ["owner", "s"]],
  bank: [["tower", "u"], ...XY, ["n", "u"], ["auto", "u"], ["owner", "s"], ["by", "s"]],
  heldStufe: [["tower", "u"], ["stufe", "u"]],
  // Neue Türme
  form: [["tower", "u"], ["form", "u"]],
  opfer: [["tower", "u"], ["typ", "T"], ...XY],
  loch: [["tower", "u"], ...XY, ["dauer", "c"]],
  wechsel: [["tower", "u"], ...XY, ["x2", "c"], ["y2", "c"]],
  haufen: [["tower", "u"], ["id", ID], ...XY],
  bombe: [["tower", "u"], ...XY, ["dauer", "c"]],
  wind: [...XY, ["r", "c"]],
  geld: [["tower", "u"], ...XY, ["n", "u"]],
  kiste: [["tower", "u"], ...XY, ["n", "u"], ["leben", "u"]],
  harpune: [["tower", "u"], ["id", ID], ...XY, ["dauer", "c"]],
  haftbombe: [["tower", "u"], ["id", ID], ...XY, ["dauer", "c"]],
  trank: [["tower", "u"], ["id", ID], ...XY, ["dauer", "c"]],
  ranke: [["tower", "u"], ["id", ID], ...XY, ["dauer", "c"]],
  gold: [["id", ID], ...XY],
  geschrumpft: [["id", ID], ["unit", "U"], ...XY],
  lied: [["tower", "u"], ...XY, ["r", "c"]],
  griff: [["tower", "u"], ["pts", "C"]],
  kombo: [["tower", "u"], ["art", "s"], ["stufe", "u"], ...XY],
  welle: [["tower", "u"], ["dauer", "c"]],
  wache: [["tower", "u"], ["id", "u"], ...XY],
  schaum: [["tower", "u"], ...XY],
  schnapp: [["tower", "u"], ["id", ID], ...XY],
  takt: [["tower", "u"], ["id", "u"], ...XY, ["dauer", "c"]],
  biss: [["tower", "u"], ["id", "u"], ["art", "u"], ...XY],
  stampfen: [["tower", "u"], ...XY, ["r", "c"]],
  sog: [["tower", "u"], ["id", ID], ...XY],
  schredder: [["tower", "u"], ...XY],
  auswurf: [["tower", "u"], ["id", ID], ...XY],
  fetzen: [["tower", "u"], ...XY],
  schuldenfrei: [["owner", "s"]],
  presse: [...XY, ["dauer", "c"]],
};

export const EVENT_KINDS = Object.keys(EVENT_SCHEMA) as Kind[];
const KIND_INDEX = new Map(EVENT_KINDS.map((k, i) => [k, i]));
const PATHS: PathId[] = ["A", "B", "C"];

/** Indizes für Ballons und Türme (kurz statt Text). */
export class EventCodec {
  private unitIdx: Map<string, number>;
  private towerIdx: Map<string, number>;
  /** Erst alle Türme, dann die Helden. */
  private typen: string[];
  constructor(private c: Content) {
    this.typen = [...c.towers, ...c.helden].map((t) => t.id);
    this.unitIdx = new Map(c.unitList.map((u, i) => [u.id, i]));
    this.towerIdx = new Map(this.typen.map((id, i) => [id, i]));
  }

  write(w: ByteWriter, ev: GameEvent): void {
    const kind = KIND_INDEX.get(ev.k);
    if (kind === undefined) throw new Error("Unbekanntes Ereignis " + ev.k);
    w.uv(kind);
    const rec = ev as unknown as Record<string, unknown>;
    for (const [name, f] of EVENT_SCHEMA[ev.k]) {
      const v = rec[name];
      if (f.endsWith("?")) {
        if (v === undefined || v === null) { w.u8(0); continue; }
        w.u8(1);
      }
      switch (f) {
        case "u": case "u?": w.uv(Number(v)); break;
        case "c": case "c?": w.c(Number(v)); break;
        case "s": w.str(String(v ?? "")); break;
        case "A": w.u8(Math.max(0, DAMAGE_TYPES.indexOf(v as DamageType))); break;
        case "U": case "U?": w.uv(this.unitIdx.get(String(v)) ?? 0); break;
        case "T": w.uv(this.towerIdx.get(String(v)) ?? 0); break;
        case "P": w.u8(Math.max(0, PATHS.indexOf(v as PathId))); break;
        case "C": { const a = v as number[]; w.uv(a.length); for (const x of a) w.c(x); break; }
      }
    }
  }

  read(r: ByteReader): GameEvent {
    const k = EVENT_KINDS[r.uv()];
    if (!k) throw new RangeError("Unbekannte Ereignisart");
    const out: Record<string, unknown> = { k };
    for (const [name, f] of EVENT_SCHEMA[k]) {
      if (f.endsWith("?")) {
        if (r.u8() === 0) { if (f === "U?") out[name] = null; continue; }
      }
      switch (f) {
        case "u": case "u?": out[name] = r.uv(); break;
        case "c": case "c?": out[name] = r.c(); break;
        case "s": out[name] = r.str(); break;
        case "A": out[name] = DAMAGE_TYPES[r.u8()] ?? DAMAGE_TYPES[0]; break;
        case "U": case "U?": out[name] = this.c.unitList[r.uv()]?.id ?? ""; break;
        case "T": out[name] = this.typen[r.uv()] ?? ""; break;
        case "P": out[name] = PATHS[r.u8()] ?? "A"; break;
        case "C": { const n = r.uv(); const a: number[] = []; for (let i = 0; i < n; i++) a.push(r.c()); out[name] = a; break; }
      }
    }
    return out as unknown as GameEvent;
  }
}

// Originalitätsprüfung (1.3, 19.2; Teil 2 Kapitel 1): keine fremden Bild-/Ton-Dateien, keine Namen oder Begriffe aus
// bekannten Spielen, außer denen, die der Auftraggeber selbst gewählt hat: Türme und Upgrades (24.12.2026, „Alle Namen wie im
// Video“) und Ballons, Luftschiffe und Bosse (26.12.2026, „Namen aus der Datei“). Die Bilder dazu sind selbst gezeichnet. Die Liste ist bewusst konservativ: Eigennamen von Türmen, Helden, Gegnern, Karten und Währungen
// bekannter Tower-Defense-Reihen (englisch und naheliegende deutsche Übertragungen) sowie Titel des Genres.
// Allgemeine Genre-Begriffe (Turm, Welle, Tarnung, Boss, Upgrade) sind erlaubt und stehen deshalb nicht darin.
import { describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = join(__dirname, "..");

const FREMD = [
  // Gegner: gewählt sind die Namen aus data/enemies.json, alles andere bleibt fremd
  "bloon", "lead balloon", "zebra balloon", "rainbow balloon", "ceramic balloon", "camo balloon", "fortified balloon",
  // Türme und Gebäude anderer Spiele
  "dart monkey", "dartaffe", "pfeilaffe", "boomerang monkey", "bumerangaffe", "bumerang affe", "tack shooter", "nagelwerfer",
  "bomb shooter", "ice monkey", "eisaffe", "glue gunner", "kleberschütze", "sniper monkey", "scharfschützenaffe",
  "monkey sub", "affen u-boot", "monkey buccaneer", "monkey ace", "affen ass", "heli pilot", "mortar monkey", "dartling",
  "wizard monkey", "zauberaffe", "super monkey", "superaffe", "ninja monkey", "ninja", "druid monkey", "druidenaffe",
  // „Bananenplantage“ (T28) ist seit Teil 3 erlaubt: Der Auftrag gibt den Namen vor (DECISIONS.md)
  "banana farm", "bananenfarm", "spike factory", "stachelfabrik", "monkey village", "affendorf",
  // „Affengeld“ und „Affenwissen“ stehen hier nicht: Beide Namen hat der Auftraggeber selbst gewählt (DECISIONS.md)
  "engineer monkey", "ingenieuraffe", "beast handler", "monkey money", "monkey knowledge",
  "monkey meadow", "affenwiese", "peashooter", "erbsenkanone", "erbsenschütze", "wall-nut", "walnuss wall",
  // Figuren anderer Spiele
  "quincy", "gwendolin", "striker jones", "obyn", "ezili", "pat fusty", "adora", "sauda", "geraldo", "corvus", "rosalia",
  "churchill", "brickell", "etienne", "vez'nan", "veznan", "lightseeker", "crazy dave", "donkey kong", "diddy",
  // Titel
  "bloons", "kingdom rush", "plants vs", "pflanzen gegen", "fieldrunners", "gemcraft", "defense grid", "orcs must die",
  "dungeon defenders", "infinitode", "mindustry", "sanctum",
];

/**
 * Namen der Türme und Upgrades gibt seit dem 24.12.2026 der Auftrag vor („Alle Namen wie im Video“, DECISIONS.md).
 * Erlaubt sind sie in den Turmdaten und dort, wo ein Text einen Turm beim Namen nennt; „MOAB“, „Bloon“ und „Ninja“ allein nur
 * in den Turmdaten. Karten, Helden und alle übrigen Texte bleiben eigene.
 */
const TURMDATEN = ["data/towers.json", "data/abilities.json"];
const NENNT_TUERME = ["data/texts.de.json", "data/maps/"];
/** Affenwissen und Kräfte (30.12.2026): Die Namen stehen in der Datei des Auftraggebers, die Texte nennen Türme und Upgrades beim Namen. */
const WISSEN = ["data/wissen.json", "data/kraefte.json"];
const TURMNAMEN = (JSON.parse(readFileSync(join(ROOT, TURMDATEN[0]), "utf8")).tuerme as { name: string }[]).map((t) => new RegExp(t.name, "gi"));
const NUR_TURMDATEN = [/Bloon/gi, /Ninja/gi];
/** Namen der Ballons, Luftschiffe und Bosse aus der Vorlage; sie dürfen in allen Texten stehen („Dreadbloon“ enthält „Bloon“). */
const gegner = JSON.parse(readFileSync(join(ROOT, "data", "enemies.json"), "utf8")) as { ballons: { id: string; name: string; optik: { farbe: string } }[]; bosse: { id: string; name: string }[] };
const GEGNERNAMEN = [...gegner.ballons, ...gegner.bosse].map((e) => new RegExp(e.name, "gi"));
/** Erlaubte Turmnamen im Text durch „Turm“ ersetzen, bevor geprüft wird. */
const ohneTurmnamen = (where: string, text: string): string => {
  const daten = TURMDATEN.some((d) => where.startsWith(d));
  text = GEGNERNAMEN.reduce((x, n) => x.replaceAll(n, "Ballon"), text);
  // Avatare heißen wie der Affe oder das Upgrade, das auf dem Bild zu sehen ist
  if (where.startsWith("data/belohnungen.json.avatare")) return "";
  if (WISSEN.some((d) => where.startsWith(d))) return /\.name$/.test(where) ? "" : [...TURMNAMEN, ...NUR_TURMDATEN, /Superaffe|Bumerangaffe|Eisaffe/gi].reduce((x, n) => x.replaceAll(n, "Turm"), text);
  if (!daten && !NENNT_TUERME.some((d) => where.startsWith(d))) return text;
  return [...TURMNAMEN, ...(daten ? NUR_TURMDATEN : [])].reduce((x, n) => x.replaceAll(n, "Turm"), text);
};

function norm(s: string): string {
  return s.toLowerCase().replace(/[‐-―_\s]+/g, " ");
}

/** Alle Zeichenketten einer JSON-Struktur samt Pfad. */
function strings(v: unknown, path: string, out: [string, string][]): void {
  if (typeof v === "string") out.push([path, v]);
  else if (Array.isArray(v)) v.forEach((x, i) => strings(x, `${path}[${i}]`, out));
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) if (!k.startsWith("_")) strings(x, `${path}.${k}`, out);
}

function walk(dir: string, out: string[]): void {
  for (const n of readdirSync(dir)) {
    if (n === "node_modules" || n === "dist" || n.startsWith(".")) continue;
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
}

describe("Originalität (1.3)", () => {
  it("keine fremden Namen oder Begriffe in Daten und Texten", () => {
    const files = readdirSync(join(ROOT, "data")).filter((f) => f.endsWith(".json") && f !== "blocklist.json").map((f) => join("data", f));
    files.push(...readdirSync(join(ROOT, "data", "maps")).filter((f) => f.endsWith(".json")).map((f) => join("data", "maps", f)));
    const all: [string, string][] = [];
    for (const f of files) strings(JSON.parse(readFileSync(join(ROOT, f), "utf8")), f, all);
    expect(all.length).toBeGreaterThan(3000);
    const hits: string[] = [];
    for (const [where, text] of all) {
      const t = ` ${norm(ohneTurmnamen(where, text))} `;
      for (const w of FREMD) {
        const n = norm(w);
        // kurze Eigennamen nur als ganzes Wort, längere auch als Wortteil
        const hit = n.length <= 5 ? new RegExp(`[^a-zäöüß]${n.replace(/[.*+?^${}()|[\]\\']/g, "\\$&")}[^a-zäöüß]`).test(t) : t.includes(n);
        if (hit) hits.push(`${where}: „${w}“ in „${text.slice(0, 80)}“`);
      }
    }
    expect(hits).toEqual([]);
  });

  it("Ballons, Luftschiffe und Bosse heißen wie in der Vorlage des Auftraggebers, und keiner der alten ist mehr da", () => {
    const namen = (f: (id: string) => boolean) => [...gegner.ballons, ...gegner.bosse].filter((e) => f(e.id)).map((e) => e.name);
    expect(namen((id) => ["rot", "blau", "gruen", "gelb", "pink", "zebra", "keramik"].includes(id))).toEqual(["Roter Ballon", "Blauer Ballon", "Grüner Ballon", "Gelber Ballon", "Pinker Ballon", "Zebra-Ballon", "Keramik-Ballon"]);
    expect(namen((id) => ["moab", "bfb", "zomg", "ddt", "bad"].includes(id))).toEqual(["MOAB", "BFB", "ZOMG", "DDT", "BAD"]);
    expect(gegner.bosse.map((b) => b.name)).toEqual(["Bloonarius", "Lych", "Vortex", "Dreadbloon", "Phayze", "Blastapopoulos", "Diamondback"]);
    expect([...gegner.ballons, ...gegner.bosse].filter((e) => /^[RWB]\d/.test(e.id))).toEqual([]);
  });

  it("keine fremden Bild-, Ton- oder Videodateien; Schrift nur Fredoka und Lilita One, beide mit OFL", () => {
    const files: string[] = [];
    for (const d of ["packages", "data", "site", "tools"]) walk(join(ROOT, d), files);
    const media = /\.(png|jpe?g|gif|webp|bmp|ico|svg|mp3|ogg|oga|wav|m4a|flac|aac|opus|mp4|webm|ttf|otf|woff2?)$/i;
    const bad = files.map((f) => relative(ROOT, f)).filter((f) => media.test(f) && !/fonts\/(fredoka-latin-\d{3}|lilita-one-latin-400)-normal\.woff2$/.test(f));
    // Einzige Ausnahme (Teil 4, 6.4): die drei App-Symbole. Sie sind selbst gezeichnet und werden von diesem Skript erzeugt.
    const eigene = [180, 192, 512].map((n) => `packages/client/public/icons/app-${n}.png`);
    expect(existsSync(join(ROOT, "tools", "ui", "app-icons.mjs"))).toBe(true);
    expect(bad.filter((f) => !eigene.includes(f))).toEqual([]);
    expect(existsSync(join(ROOT, "site", "fonts", "OFL.txt"))).toBe(true);
    // Jede Schrift liefert ihre Lizenz mit aus
    for (const [f, name] of [["OFL.txt", "Fredoka"], ["OFL-LilitaOne.txt", "Lilita One"]]) {
      const text = readFileSync(join(ROOT, "packages", "client", "public", "fonts", f), "utf8");
      expect(text).toContain(name);
      expect(text).toContain("SIL Open Font License");
    }
  });
});

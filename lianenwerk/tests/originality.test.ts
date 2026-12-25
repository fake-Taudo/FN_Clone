// Originalitätsprüfung (1.3, 19.2; Teil 2 Kapitel 1): keine fremden Bild-/Ton-Dateien, keine Namen oder Begriffe aus
// bekannten Spielen. Ballons sind seit Teil 2 erlaubt (Pauls Wunsch), aber eigene: kein „Bloon“, keine Luftschiff-Klassen,
// keine Sondertypen und nicht die Farbreihenfolge des Referenzspiels. Die Liste ist bewusst konservativ: Eigennamen von Türmen, Helden, Gegnern, Karten und Währungen
// bekannter Tower-Defense-Reihen (englisch und naheliegende deutsche Übertragungen) sowie Titel des Genres.
// Allgemeine Genre-Begriffe (Turm, Welle, Tarnung, Boss, Upgrade) sind erlaubt und stehen deshalb nicht darin.
import { describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = join(__dirname, "..");

const FREMD = [
  // Gegner-Konzepte anderer Spiele
  "bloon", "moab", "zomg", "bfb", "ddt", "dreadbloon", "bloonarius", "phayze", "lych",
  // Sondertypen und Eigenschaften des Ballon-Referenzspiels (Teil 2 Kapitel 1)
  "bleiballon", "lead balloon", "zebraballon", "zebra balloon", "regenbogenballon", "rainbow balloon", "keramikballon",
  "ceramic balloon", "glanzballon", "camo balloon", "tarnballon", "regrow", "nachwachsend", "fortified balloon",
  // Türme und Gebäude anderer Spiele
  "dart monkey", "dartaffe", "pfeilaffe", "boomerang monkey", "bumerangaffe", "bumerang affe", "tack shooter", "nagelwerfer",
  "bomb shooter", "ice monkey", "eisaffe", "glue gunner", "kleberschütze", "sniper monkey", "scharfschützenaffe",
  "monkey sub", "affen u-boot", "monkey buccaneer", "monkey ace", "affen ass", "heli pilot", "mortar monkey", "dartling",
  "wizard monkey", "zauberaffe", "super monkey", "superaffe", "ninja monkey", "ninja", "druid monkey", "druidenaffe",
  // „Bananenplantage“ (T28) ist seit Teil 3 erlaubt: Der Auftrag gibt den Namen vor (DECISIONS.md)
  "banana farm", "bananenfarm", "spike factory", "stachelfabrik", "monkey village", "affendorf",
  // „Affengeld“ steht hier nicht: Den Namen hat der Auftraggeber für die Spielarten selbst gewählt (DECISIONS.md)
  "engineer monkey", "ingenieuraffe", "beast handler", "monkey money", "monkey knowledge", "affenwissen",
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
 * in den Turmdaten. Ballons, Karten, Helden und alle übrigen Texte bleiben eigene.
 */
const TURMDATEN = ["data/towers.json", "data/abilities.json"];
const NENNT_TUERME = ["data/texts.de.json", "data/maps/"];
const TURMNAMEN = (JSON.parse(readFileSync(join(ROOT, TURMDATEN[0]), "utf8")).tuerme as { name: string }[]).map((t) => new RegExp(t.name, "gi"));
const NUR_TURMDATEN = [/MOAB/gi, /Bloon/gi, /Ninja/gi];
/** Erlaubte Turmnamen im Text durch „Turm“ ersetzen, bevor geprüft wird. */
const ohneTurmnamen = (where: string, text: string): string => {
  const daten = TURMDATEN.some((d) => where.startsWith(d));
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

  it("eigene Ballons: 35 Gegner, kein fremder Name, Basiskette nicht in der Farbreihenfolge des Referenzspiels", () => {
    const e = JSON.parse(readFileSync(join(ROOT, "data", "enemies.json"), "utf8")) as Record<string, { id: string; name: string; optik: { farbe: string } }[]>;
    const names = [...e.rostlinge, ...e.waechter, ...e.bosse].map((x) => norm(x.name));
    expect(names.length).toBe(35);
    for (const n of names) expect(n).not.toMatch(/bloon|moab|zomg/);
    // Farbfamilie aus dem Farbton; das Referenzspiel beginnt mit Rot, Blau, Grün, Gelb, Rosa
    const family = (hex: string): string => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
      const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
      if (d < 0.15) return l > 0.6 ? "weiss" : l < 0.25 ? "schwarz" : "grau";
      let hue = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
      hue = (hue * 60 + 360) % 360;
      if (hue < 15 || hue >= 345) return "rot";
      if (hue < 40) return "orange";
      if (hue < 70) return "gelb";
      if (hue < 160) return "gruen";
      if (hue < 200) return "tuerkis";
      if (hue < 255) return "blau";
      if (hue < 290) return "violett";
      return "rosa";
    };
    const chain = ["R01", "R02", "R03", "R04", "R05"].map((id) => family(e.rostlinge.find((x) => x.id === id)!.optik.farbe));
    expect(chain[0]).not.toBe("rot"); // die schwächste Klasse ist bei uns nicht rot
    expect(chain).not.toEqual(["rot", "blau", "gruen", "gelb", "rosa"]);
    // keine zwei aufeinanderfolgenden Klassen in derselben Farbfamilie (Unterscheidbarkeit, Teil 2 Kapitel 5.3)
    for (let i = 1; i < chain.length; i++) expect(chain[i]).not.toBe(chain[i - 1]);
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

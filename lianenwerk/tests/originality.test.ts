// Originalitätsprüfung (1.3, 19.2): keine fremden Bild-/Ton-Dateien, keine Namen oder Begriffe aus bekannten Spielen,
// keine Ballons. Die Liste ist bewusst konservativ: Eigennamen von Türmen, Helden, Gegnern, Karten und Währungen
// bekannter Tower-Defense-Reihen (englisch und naheliegende deutsche Übertragungen) sowie Titel des Genres.
// Allgemeine Genre-Begriffe (Turm, Welle, Tarnung, Boss, Upgrade) sind erlaubt und stehen deshalb nicht darin.
import { describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = join(__dirname, "..");

const FREMD = [
  // Gegner-Konzepte anderer Spiele
  "ballon", "balloon", "bloon", "moab", "zomg", "dreadbloon", "bloonarius", "phayze", "lych",
  // Türme und Gebäude anderer Spiele
  "dart monkey", "dartaffe", "pfeilaffe", "boomerang monkey", "bumerangaffe", "bumerang affe", "tack shooter", "nagelwerfer",
  "bomb shooter", "ice monkey", "eisaffe", "glue gunner", "kleberschütze", "sniper monkey", "scharfschützenaffe",
  "monkey sub", "affen u-boot", "monkey buccaneer", "monkey ace", "affen ass", "heli pilot", "mortar monkey", "dartling",
  "wizard monkey", "zauberaffe", "super monkey", "superaffe", "ninja monkey", "ninja", "druid monkey", "druidenaffe",
  "banana farm", "bananenfarm", "bananenplantage", "spike factory", "stachelfabrik", "monkey village", "affendorf",
  "engineer monkey", "ingenieuraffe", "beast handler", "monkey money", "affengeld", "monkey knowledge", "affenwissen",
  "monkey meadow", "affenwiese", "peashooter", "erbsenkanone", "erbsenschütze", "wall-nut", "walnuss wall",
  // Figuren anderer Spiele
  "quincy", "gwendolin", "striker jones", "obyn", "ezili", "pat fusty", "adora", "sauda", "geraldo", "corvus", "rosalia",
  "churchill", "brickell", "etienne", "vez'nan", "veznan", "lightseeker", "crazy dave", "donkey kong", "diddy",
  // Titel
  "bloons", "kingdom rush", "plants vs", "pflanzen gegen", "fieldrunners", "gemcraft", "defense grid", "orcs must die",
  "dungeon defenders", "infinitode", "mindustry", "sanctum",
];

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
      const t = ` ${norm(text)} `;
      for (const w of FREMD) {
        const n = norm(w);
        // kurze Eigennamen nur als ganzes Wort, längere auch als Wortteil
        const hit = n.length <= 5 ? new RegExp(`[^a-zäöüß]${n.replace(/[.*+?^${}()|[\]\\']/g, "\\$&")}[^a-zäöüß]`).test(t) : t.includes(n);
        if (hit) hits.push(`${where}: „${w}“ in „${text.slice(0, 80)}“`);
      }
    }
    expect(hits).toEqual([]);
  });

  it("Gegner sind Maschinen, keine Ballons", () => {
    const e = JSON.parse(readFileSync(join(ROOT, "data", "enemies.json"), "utf8")) as Record<string, { name: string }[]>;
    const names = [...e.rostlinge, ...e.waechter, ...e.bosse].map((x) => norm(x.name));
    expect(names.length).toBe(35);
    for (const n of names) expect(n).not.toMatch(/ballon|balloon|bloon/);
  });

  it("keine fremden Bild-, Ton- oder Videodateien; Schrift nur Fredoka mit OFL", () => {
    const files: string[] = [];
    for (const d of ["packages", "data", "site", "tools"]) walk(join(ROOT, d), files);
    const media = /\.(png|jpe?g|gif|webp|bmp|ico|svg|mp3|ogg|oga|wav|m4a|flac|aac|opus|mp4|webm|ttf|otf|woff2?)$/i;
    const bad = files.map((f) => relative(ROOT, f)).filter((f) => media.test(f) && !/fonts\/fredoka-latin-\d{3}-normal\.woff2$/.test(f));
    expect(bad).toEqual([]);
    expect(existsSync(join(ROOT, "site", "fonts", "OFL.txt"))).toBe(true);
  });
});

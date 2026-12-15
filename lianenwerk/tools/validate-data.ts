// Datenvalidierung (19.1 Nr. 3): JSON-Schemas, eindeutige IDs, gültige Referenzen,
// kein Upgrade ohne Text/Icon/Sound, nur bekannte Spezialverhalten.
// Aufruf: npm run validate
import Ajv, { type ErrorObject } from "ajv";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { KNOWN_ABILITY_EFFECTS, KNOWN_FLAGS, KNOWN_SPEZIAL } from "../packages/sim/src/towerStats";
import { readAll, readJson, type RawData } from "./lib/dataFiles";

export interface Report { errors: string[]; checked: string[] }

function fmt(file: string, errs: ErrorObject[] | null | undefined): string[] {
  return (errs || []).map((e) => `${file}: ${e.instancePath || "/"} ${e.message}${e.params && "additionalProperty" in e.params ? ` (${String(e.params.additionalProperty)})` : ""}`);
}

export function validateData(d: RawData = readAll()): Report {
  const errors: string[] = [];
  const checked: string[] = [];
  const ajv = new Ajv({ allErrors: true, strict: true, strictRequired: false, allowUnionTypes: true });
  const schema = (name: string) => ajv.compile(readJson(join("schemas", name)));

  const files: [string, unknown, string][] = [
    ["towers.json", d.towers, "towers.schema.json"],
    ["enemies.json", d.enemies, "enemies.schema.json"],
    ["modes.json", d.modes, "modes.schema.json"],
    ["balance.json", d.balance, "balance.schema.json"],
    ["texts.json", d.texts, "texts.schema.json"],
  ];
  const mapSchema = schema("map.schema.json");
  for (const [file, data, sch] of files) {
    const v = schema(sch);
    if (!v(data)) errors.push(...fmt(file, v.errors));
    checked.push(file);
  }
  for (const m of d.maps) {
    const file = `maps/${m.id}.json`;
    if (!mapSchema(m)) errors.push(...fmt(file, mapSchema.errors));
    checked.push(file);
  }
  if (errors.length) return { errors, checked };

  // ---------- Eindeutige IDs ----------
  const seen = new Map<string, string>();
  const unique = (id: string, where: string) => {
    if (seen.has(id)) errors.push(`Doppelte ID ${id} (${where} und ${seen.get(id)})`);
    else seen.set(id, where);
  };
  for (const t of d.towers.tuerme) {
    unique(t.id, "Turm");
    unique(t.aktiv.id, `Fähigkeit von ${t.id}`);
    for (const p of ["A", "B", "C"] as const) t.pfade[p].forEach((u, i) => {
      unique(u.id, `Upgrade von ${t.id}`);
      const want = `${t.id}${p}${i + 1}`;
      if (u.id !== want) errors.push(`${t.id}: Upgrade ${u.id} steht an Stelle ${want}`);
      if (!u.text.trim() || !u.icon.trim() || !u.sound.trim()) errors.push(`${u.id}: Text, Icon oder Sound fehlt`);
      for (const e of u.effekte) {
        if (e.modus === "spezial" && !KNOWN_SPEZIAL.includes(e.spezial!)) errors.push(`${u.id}: unbekanntes Spezialverhalten „${e.spezial}“`);
        if (e.modus === "flag" && !KNOWN_FLAGS.includes(e.flag!)) errors.push(`${u.id}: unbekanntes Flag „${e.flag}“`);
      }
    });
    if (!KNOWN_ABILITY_EFFECTS.includes(t.aktiv.wirkung.typ)) errors.push(`${t.aktiv.id}: unbekannte Fähigkeits-Wirkung „${t.aktiv.wirkung.typ}“`);
    if (!t.aktiv.id.startsWith(t.id + "_")) errors.push(`${t.aktiv.id}: Fähigkeits-ID muss mit ${t.id}_ beginnen`);
  }
  const nums = d.towers.tuerme.map((t) => t.id);
  if (nums.join() !== [...nums].sort().join()) errors.push("Türme sind nicht nach ID sortiert");

  const enemyIds = new Set(d.enemies.rostlinge.map((r) => r.id));
  for (const r of d.enemies.rostlinge) unique(r.id, "Rostling");
  for (const w of d.enemies.waechter) unique(w.id, "Wächter");
  for (const b of d.enemies.bosse) unique(b.id, "Boss");
  for (const m of d.enemies.modifikatoren) unique(m.id, "Modifikator");
  for (const m of d.maps) unique(m.id, "Karte");
  for (const m of d.modes.modi) unique(m.id, "Modus");

  // ---------- Referenzen ----------
  const kidsOk = (owner: string, kids: { id: string }[]) => {
    for (const k of kids) if (!enemyIds.has(k.id)) errors.push(`${owner}: Kind ${k.id} gibt es nicht`);
  };
  for (const r of d.enemies.rostlinge) {
    kidsOk(r.id, r.kinder);
    for (const art of r.immun) if (r.resistent.includes(art)) errors.push(`${r.id}: ${art} ist zugleich immun und resistent`);
  }
  for (const w of d.enemies.waechter) kidsOk(w.id, w.kinder);
  for (const b of d.enemies.bosse) {
    kidsOk(b.id, b.kinder);
    const ab = b.phasen.map((p) => p.ab);
    if (ab[0] !== 1) errors.push(`${b.id}: erste Phase muss bei 1 (volle Hülle) beginnen`);
    for (let i = 1; i < ab.length; i++) if (!(ab[i] < ab[i - 1])) errors.push(`${b.id}: Phasen müssen absteigend sortiert sein`);
    for (const p of b.phasen) for (const e of p.effekte) {
      if (typeof e.id === "string" && !enemyIds.has(e.id)) errors.push(`${b.id}/${p.name}: Rostling ${e.id} gibt es nicht`);
    }
  }
  // Kinder-Ketten müssen enden (keine Zyklen)
  const byId = new Map(d.enemies.rostlinge.map((r) => [r.id, r]));
  const depth = (id: string, path: string[]): number => {
    if (path.includes(id)) { errors.push(`Zyklus in Kinder-Kette: ${[...path, id].join(" → ")}`); return 0; }
    const r = byId.get(id);
    if (!r) return 0;
    return 1 + Math.max(0, ...r.kinder.map((k) => depth(k.id, [...path, id])));
  };
  for (const r of d.enemies.rostlinge) depth(r.id, []);

  // Modi: Wächter- und Bossrunden innerhalb der Rundenzahl, letzter Boss vorhanden
  const bossNums = new Set(d.enemies.bosse.map((b) => b.nummer));
  const guardNums = new Set(d.enemies.waechter.map((w) => w.nummer));
  for (const m of d.modes.modi) {
    for (const r of [...m.waechter, ...m.bosse]) if (r > m.runden) errors.push(`Modus ${m.id}: Runde ${r} liegt nach der letzten Runde ${m.runden}`);
    if (!bossNums.has(m.letzterBoss)) errors.push(`Modus ${m.id}: Boss ${m.letzterBoss} gibt es nicht`);
    if (m.bosse.length > bossNums.size) errors.push(`Modus ${m.id}: mehr Bossrunden als Bosse`);
    if (m.waechter.length > guardNums.size) errors.push(`Modus ${m.id}: mehr Wächterrunden als Wächter`);
    if (!m.bosse.includes(m.runden)) errors.push(`Modus ${m.id}: die letzte Runde muss eine Bossrunde sein`);
  }
  // Karten: Weg-Referenzen
  for (const m of d.maps) {
    const ids = new Set(m.wege.map((w) => w.id));
    for (const w of m.wege) {
      if (w.muendetIn && !ids.has(w.muendetIn.weg)) errors.push(`${m.id}/${w.id}: mündet in unbekannten Weg ${w.muendetIn.weg}`);
      for (const s of w.weichen || []) for (const z of s.ziele) if (!ids.has(z)) errors.push(`${m.id}/${w.id}: Weiche zeigt auf unbekannten Weg ${z}`);
    }
    const hs = new Set<string>();
    for (const o of m.hindernisse) { if (hs.has(o.id)) errors.push(`${m.id}: Hindernis-ID ${o.id} doppelt`); hs.add(o.id); }
  }
  return { errors, checked };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const r = validateData();
  if (r.errors.length) {
    console.error(`Datenvalidierung: ${r.errors.length} Fehler`);
    for (const e of r.errors) console.error("  ✗ " + e);
    process.exit(1);
  }
  console.log(`Datenvalidierung: alles gültig (${r.checked.length} Dateien: ${r.checked.join(", ")})`);
}

// Prüfung von data/music.json über das Schema hinaus (14.4).
import type { MapDef } from "../../packages/sim/src/types";
import type { SongDef } from "../../packages/client/src/audio/compose";
import { INSTRUMENT_ROLES } from "../../packages/client/src/audio/instruments";
import { parseChord, pitchClass } from "../../packages/client/src/audio/theory";

export function checkMusic(file: { stuecke: SongDef[] }, maps: MapDef[]): string[] {
  const errors: string[] = [];
  const songs = file.stuecke;
  const ids = new Set<string>();
  const seeds = new Set<number>();
  for (const s of songs) {
    const w = `music.json ${s.id}`;
    if (ids.has(s.id)) errors.push(`${w}: doppelt`);
    ids.add(s.id);
    if (seeds.has(s.seed)) errors.push(`${w}: Seed ${s.seed} doppelt (jede Karte braucht eigene Melodien)`);
    seeds.add(s.seed);
    if (s.id === "MENU" ? s.karte !== null : s.karte !== s.id) errors.push(`${w}: Feld „karte“ passt nicht zur ID`);
    try { pitchClass(s.grundton); for (const c of s.akkorde) parseChord(c); } catch (e) { errors.push(`${w}: ${(e as Error).message}`); }
    const roles: [keyof SongDef["instrumente"], readonly string[]][] = [
      ["bass", INSTRUMENT_ROLES.bass], ["pad", INSTRUMENT_ROLES.pad], ["melodie", INSTRUMENT_ROLES.melodie],
      ["arpeggio", INSTRUMENT_ROLES.melodie], ["spezial", INSTRUMENT_ROLES.spezial],
    ];
    for (const [role, list] of roles) if (!list.includes(s.instrumente[role])) errors.push(`${w}: unbekanntes Instrument „${s.instrumente[role]}“ für ${role}`);
    for (const v of Object.keys(s.rhythmus)) if (!(INSTRUMENT_ROLES.rhythmus as readonly string[]).includes(v)) errors.push(`${w}: unbekannte Rhythmus-Stimme „${v}“`);
    if (!Object.values(s.rhythmus).some((p) => p.includes("x"))) errors.push(`${w}: Rhythmus ohne betonten Schlag`);
    const m = maps.find((x) => x.id === s.karte);
    if (s.karte && !m) errors.push(`${w}: Karte ${s.karte} gibt es nicht`);
    if (m) {
      if (m.musik.bpm !== s.bpm) errors.push(`${w}: ${s.bpm} BPM, die Karte nennt ${m.musik.bpm}`);
      const plain = s.akkorde.map((c) => c.replace("(lyd)", ""));
      if (plain.join(" ") !== m.musik.akkorde.join(" ")) errors.push(`${w}: Akkorde ${plain.join(" ")} passen nicht zur Karte (${m.musik.akkorde.join(" ")})`);
    }
  }
  for (const m of maps) if (!ids.has(m.id)) errors.push(`music.json: Stück für ${m.id} fehlt`);
  if (!ids.has("MENU")) errors.push("music.json: Menümusik fehlt");
  return errors;
}

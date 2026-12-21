// Gemeinsame deutsche Namen für Schadensarten und Modifikatoren (Modifikatoren aus den Gegnerdaten).
import enemies from "@data/enemies.json";

export const DMG_NAME: Record<string, string> = { stich: "Stich", wucht: "Wucht", energie: "Energie", hitze: "Hitze", frost: "Frost", saeure: "Säure", explosion: "Explosion", natur: "Natur" };
export const MOD_NAME: Record<string, string> = Object.fromEntries(enemies.modifikatoren.map((m) => [m.id, m.name]));

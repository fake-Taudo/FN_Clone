// Kräftevergleich der Helden: Schaden je Sekunde je Stufe neben Türmen mit ähnlichem Preis.
// Aufruf: npx tsx tools/balance/helden.ts
import { contentFromDisk } from "../lib/dataFiles";
import { heldStufenPreis, heldXpBis } from "../../packages/sim/src/helden";
import { towerPrice, upgradePrice } from "../../packages/sim/src/balance";
import { benchTower } from "./towerBench";

const c = contentFromDisk(), mode = c.mode.get("mittel")!, r = c.heldenRegeln;
const n = (x: number, l = 7) => x.toFixed(1).padStart(l);
for (const d of c.helden) {
  console.log(`\n${d.id} ${d.name}`);
  let preis = towerPrice(d, mode);
  for (let s = 1; s <= 10; s++) {
    const b = benchTower(c, d.id, [s - 1, 0, 0]);
    console.log(`  Stufe ${String(s).padStart(2)}  Strom ${n(b.strom)}  zäh ${n(b.zaeh)}  Sofortpreis bis hier ${preis}`);
    preis += heldStufenPreis(r, s, heldXpBis(r, s), mode) ?? 0;
  }
}
console.log("\nTürme zum Vergleich (Preis, Strom, zäh)");
for (const id of ["T01", "T05", "T03", "T04", "T11", "T15", "T20", "T21"]) {
  const d = c.tower.get(id)!;
  for (const combo of [[2, 0, 0], [3, 2, 0], [4, 2, 0], [5, 2, 0]] as [number, number, number][]) {
    let p = towerPrice(d, mode);
    combo.forEach((k, i) => { for (let s = 1; s <= k; s++) p += upgradePrice(c, d, (["A", "B", "C"] as const)[i], s, mode); });
    const b = benchTower(c, id, combo);
    console.log(`  ${id} ${combo.join("")}  ${String(p).padStart(6)}  ${n(b.strom)}  ${n(b.zaeh)}`);
  }
}

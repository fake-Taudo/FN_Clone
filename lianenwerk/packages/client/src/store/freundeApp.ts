// Die Freunde-Verbindung der App (eine Instanz je Seite) mit der Karte, die Freunde von diesem Gerät sehen.
import { FreundeDienst } from "../net/freunde";
import { profile, store } from "./app";

export const freunde = new FreundeDienst(store, () => {
  const p = profile.value;
  return { name: p.name, bild: profile.held, stufe: p.level, medaillen: Object.values(p.siegel).reduce((n, l) => n + l.length, 0), siege: p.stats.siege };
});

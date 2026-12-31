// Die Freunde-Verbindung der App (eine Instanz je Seite) mit der Karte, die Freunde von diesem Gerät sehen.
import type { FreundKarte } from "@sim/net/freunde";
import { FreundeDienst } from "../net/freunde";
import { profile, store } from "./app";
import { medaillenZahl, profilKarte } from "./werte";

/** Bild, Banner und Zahlen gehen nur mit, solange „Freunde sehen mein Profil“ an ist. */
function karte(): FreundKarte {
  const p = profile.value;
  return { name: p.name, bild: profile.held, stufe: p.level, medaillen: medaillenZahl(p), siege: p.stats.siege, ...(p.teilen.an ? { avatar: p.bild, banner: p.banner, profil: profilKarte(profile, freunde?.liste.value.freunde.length ?? 0) } : {}) };
}
export const freunde: FreundeDienst = new FreundeDienst(store, karte);

let letzte = "";
profile.subscribe(() => { const k = JSON.stringify(karte()); if (k !== letzte) { letzte = k; freunde.karteNeu(); } });

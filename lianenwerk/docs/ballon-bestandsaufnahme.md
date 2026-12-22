# Ballon-Umbau · Bestandsaufnahme (Teil 2, Phase 0)

Stand: 21.12.2026 · Branch `ballon-umbau` (abgezweigt von 5492c7f, dem Live-Stand)

## 1. Ausgangslage und Branches

- Auf dem Remote gibt es **kein `main`**. Das Live-Spiel auf `lianenwerk.onrender.com` wird von `claude/keen-davinci-svrfqe` gebaut (Auto-Deploy). Dieser Stand (5492c7f, lokal als Tag `lianenwerk-main-basis` markiert) gilt in allen Vergleichen als **„main“**.
- Wie in V3 verlangt, liegen die Teile auf gestapelten Branches: `ballon-umbau` → `bananen-system` → `ui-overhaul`. Der Push auf `ballon-umbau` klappt. Das Live-Spiel bleibt deshalb unverändert, bis Paul den Merge freigibt.
- Auf `claude/keen-davinci-svrfqe` ändert sich bis zur Freigabe nur die Fortschrittsseite (`progress.json`).
- Alle Vergleiche nutzen `BASE_REF`. Standard ist `origin/claude/keen-davinci-svrfqe`.

## 2. Wo was entsteht

| Bereich | Ort | Befund |
|---|---|---|
| Gegnerdaten | `data/enemies.json` (`rostlinge`, `modifikatoren`, `waechter`, `bosse`) | Name, `text`, `warnung`, Phasennamen und `optik {form, farbe}` stehen am Datensatz. Die Simulation liest `optik` nie. |
| Kollisionsradius | `packages/sim/src/content.ts` | Hängt nur an der Schicht-HP (0,28 / 0,34 / 0,42), Wächter 0,5, Bosse 0,62. Teil 2 fasst das nicht an. |
| Zentrale Texte | `data/texts.de.json` über `packages/sim/src/texts.ts` (`fehler`, `meldung`, `TEXTS`) | Ladetipps (71), Ranka-Sprüche, Hinweise, Fehler und Meldungen sind zentral. Viele UI-Texte stehen aber noch hartkodiert in `packages/client/src` (siehe 3). |
| Gegnergrafik | `packages/client/src/render/enemyArt.ts` (`drawEnemy` je `form`) | Roboter mit Rädern, Raupen, Rotoren und Linsenaugen; 4 Frames. |
| Sprite-Cache | `packages/client/src/render/renderer.ts` (`enemySprite`) | Schlüssel: Einheit × Frame × Treffer-Blitz. Wippen, Fliegerhöhe (`FLY_HEIGHT` 15), Seilbahn-Gondel, Elite-Ring und Lebensleiste laufen in `drawEnemyAt`. |
| Statuseffekte | `packages/client/src/render/status.ts` | Symbole je Status-Bit, höchstens 3 plus „+“. |
| Boss-Effekte | `render/bossFx.ts` | Warnmarker, Netz und Glutspur. |
| Ereignisse → Effekte | `game/session.ts` (`pop`, `kill`, `immun`, `leak`, `phase`, `bossIn`, `bossDown` …) | `pop` liefert `next`, die nächste Schicht. Darauf setzt die Platzen-Animation auf. |
| Ereignisse → Klang | `audio/gameAudio.ts` → `audio/sfx.ts` (`zerstoeren`, `immun`, `durchbruch`, `panzerwechsel` …) | Alles prozedural (WebAudio). Es gibt schon eine Stimmenbegrenzung pro Klang (`audio/engine.ts`). |
| Info-Blase | `ui/enemyTip.ts` | Gedrückthalten bzw. Hover. Zeigt Hülle, Tempo und Eigenschaften (hartkodierte Texte). |
| Werkbuch | `screens/werkbuch.ts` | Reiter Türme · Rostlinge · Wächter & Bosse · Status · Schadensarten. Entdeckungen stehen im Profil unter `werkbuch.rostlinge/waechter/bosse`. |
| Rundenvorschau | `ui/hud.ts` (Chips) | Zeigt Symbole der Gegnertypen mit Anzahl (`cl-head` „… Rostlinge“). |
| Originalitätstest | `tests/originality.test.ts` | Verbietet heute „ballon“ (Master 1.3). Laut V2 entfällt das Verbot auf Pauls Wunsch. Referenz-Begriffe wie „bloon“ und „moab“ bleiben verboten. |

## 3. Begriffe-Scan (Ausgangsstand)

`npx tsx tests/ballon/terms-scan.ts --report` prüft alle Zeichenketten in den Daten, die String-Literale im Code von Client, Server und Simulation, `index.html` und das README.

| Begriff | Treffer |
|---|---:|
| Rostling | 186 |
| Rost… (Rostfraß, Rostbändiger, …) | 260 (enthält Rostling) |
| Hülle(n) | 40 |
| Maschine | 25 |
| Durchbruch | 18 |
| Walze | 11 |

Die meisten Treffer stehen in `towers.json` (143, Upgrade-Texte), `texts.de.json` (133), den Karten-Beschreibungen (~75) und `lexicon.ts`, `werkbuch.ts`, `results.ts`, `enemyTip.ts`, `coop.ts`.

Nur zur Durchsicht (47 Treffer): „Drohne“, „Panzer“ und „Bot“. Die Drohnen sind Technik der Affen (Türme), keine Gegner, und bleiben deshalb. „Panzer“ passt zum Panzerballon und bleibt dort, wo es um Panzerung geht.

## 4. Prüfwerkzeuge (neu, `tests/ballon/`)

| Werkzeug | Zweck | Ausgangsstand |
|---|---|---|
| `verify-unchanged.ts` | Vergleicht `enemies.json` streng mit der Basis. Frei sind nur `name`, `text`, `warnung`, `optik`, `klang` und `konter`. Bei allen anderen Datendateien müssen Struktur, Zahlen und Wahrheitswerte gleich bleiben. | ✓ 29 Dateien gleich |
| `fingerprint.ts` + `baseline-sim.json` | 8 Bot-Partien (Balance-Simulator, eingefrorene Turmkraft-Tabelle `kraft-basis.json`) plus 2 Ereignis-Spuren mit Hash über jedes Ereignis jedes Ticks, ohne Anzeigetexte | Basis geschrieben, Vergleich ✓ bit-identisch (M10 Schwer läuft bis Runde 70, mit Wächtern und Bossen) |
| `make-fixtures.ts` + `fixtures/` | Spielstand (M06 Mittel, Runde 13) und Profil (Level 14, Werkbuch-Entdeckungen) vom Ausgangsstand | — |
| `compat.test.ts` | Der alte Spielstand lädt und spielt drei Runden bit-identisch weiter. Das alte Profil behält Werkbuch, Siegel und Level. | ✓ 2/2 |
| `terms-scan.ts` | Begriffe-Scan. `--set ballon`, `bananen` oder `alle`. | ✗ ~540 Treffer (erwartet) |
| `screens.mjs` | Gleiche Szenen vorher und nachher (Entwicklermenü) | 16 Bilder in `docs/ballon-screens/vorher` |

## 5. Entscheidungen für den Umbau

- **Interne Namen bleiben**, wo ein Umbenennen Daten, Spielstände oder das Netzwerkprotokoll berühren würde. Beispiele: `rostlinge` (Datenfeld und Profil-Werkbuch), `huelleHp`, `kind: "rostling"`, `kerne`, Ereignisnamen und Klang-IDs. Die vollständige Liste steht im Abschlussbericht.
- **Sichtbare Texte:** Die Texte der Datensätze (Gegner, Türme, Karten) bleiben an ihren Datensätzen, wie es die Architektur vorsieht (Teil 2, Phase 2: „in den Daten“). Hartkodierte UI-Texte mit Gegner- oder Währungsbegriffen ziehen nach `texts.de.json`. Die Grundbegriffe stehen dort gesammelt unter `begriffe` (Ballon, Schicht, Zeppelin, Luftschiff …), siehe V6.4.
- **Optik in den Daten:** `optik` bekommt zusätzlich `muster` und `groesse` (rein visuell, `verify-unchanged` erlaubt das). Die Form-IDs werden zu Ballon-Formen.
- **Originalitätstest:** „ballon“ und „balloon“ fliegen aus der Verbotsliste. Neu verboten sind die Sondertypen des Referenzspiels und deren Farbreihenfolge (Test über die Basiskette).

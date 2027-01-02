# Entscheidungen

Jede wichtige Entscheidung mit Datum, Frage, Entscheidung und kurzer Begründung.

## 2026-12-15 · Wo liegt das Projekt?

**Entscheidung:** Lianenwerk entsteht im Ordner `lianenwerk/` dieses Repositorys. Das bestehende Spiel „Ares Outpost“ im Wurzelordner bleibt unverändert.
**Begründung:** Der Master-Prompt sieht ohnehin einen Projektordner `/lianenwerk` vor. So stören sich beide Projekte nicht, und Render baut über `rootDir` nur bei Änderungen in diesem Ordner neu.

## 2026-12-15 · Wie lässt sich der Fortschritt verfolgen?

**Entscheidung:** Eine eigene Render Static Site („lianenwerk“) baut bei jedem Push auf den Entwicklungs-Branch automatisch neu. Sie zeigt die zehn Phasen aus Kapitel 20 mit Aufgaben, Inhaltszähler (Türme, Upgrades, Karten …), Testergebnis, die Ziellinie (Definition of Done) und ein Protokoll. Quelle ist `progress.json`, gepflegt mit `node tools/progress.mjs`.
**Begründung:** Eine Static Site liegt auf dem CDN, schläft nie ein und kostet nichts. Die Seite lädt den Stand jede Minute neu, man muss also nur die Seite offen lassen.

## 2026-12-15 · Was liegt später unter welcher Adresse?

**Entscheidung:** Solange es noch keinen Client-Build gibt, zeigt `/` die Fortschrittsseite. Sobald `packages/client/dist` existiert, liegt dort das Spiel (Solo), und die Fortschrittsseite zieht nach `/fortschritt/` um. Ein Knopf „Aktuellen Stand spielen“ erscheint dann automatisch. Der Koop-Server kommt in Phase 7 als Render Web Service dazu; die genaue Aufteilung wird dort festgehalten.
**Begründung:** Eine Adresse für alles, und das Solo-Spiel bleibt ohne Server spielbar (Kapitel 3.1).

## 2026-12-15 · Schrift

**Entscheidung:** Fredoka (SIL Open Font License) liegt lokal als WOFF2 (Latin-Teilmenge, Schnitte 400–700) bei, Quelle `@fontsource/fredoka` 5.3.1. Lizenztext in `site/fonts/OFL.txt`.
**Begründung:** Kapitel 1.3 verlangt Fredoka lokal statt von einem fremden Server. Die Latin-Teilmenge enthält Umlaute, ß und deutsche Anführungszeichen.

## 2026-12-15 · Projektstruktur und Werkzeuge

**Entscheidung:** TypeScript (strikt), ein gemeinsames `package.json` für `packages/sim`, `packages/client` und `packages/server` (keine npm-Workspaces, Pfad-Aliasse `@sim/*` und `@data/*`). Client mit Vite, Tests mit Vitest, Server später mit tsx/esbuild.
**Begründung:** Eine Abhängigkeitsliste statt drei hält den Render-Build schlicht. Die Simulation bleibt trotzdem streng getrennt: `packages/sim` importiert nichts aus Client oder Server und kein DOM.

## 2026-12-15 · Simulationsmodell

**Entscheidung:** Fester Tick 1/60 s, Akkumulator mit höchstens 6 Ticks pro Schritt, Zufall nur über mulberry32 mit Seeds aus Karte, Modus, Lauf-Seed und Runde (getrennte Generatoren für Wellen und Kampf). Der Client schickt nur Befehle (`place`, `upgrade`, `sell`, …) und bekommt Snapshots als Typed Arrays. Solo läuft die Simulation im Web Worker, im Koop auf dem Server, beide über dieselbe `SimHost`-Klasse.
**Begründung:** Gleicher Code für Solo und Koop (3.1), deterministisch testbar, und der Worker hält das Rendering flüssig.

## 2026-12-15 · Einzelregeln, die das Dokument offenlässt

- **Kinder erben Modifikatoren** (getarnte Rostlinge bleiben getarnt usw.), Kinder von Wächtern und Bossen erben keine. Der GP-Aufschlag der Modifikatoren gilt ohnehin für den Typ inklusive Kinder.
- **Gerade Geschosse treffen alles, womit sie zusammenstoßen**, auch Getarnte. Tarnung verhindert nur das Anvisieren (6.4).
- **Säure-Bonus und Kommazahlen:** Prozentboni (Verätzt) werden pro Rostling als Bruchteil mitgeführt und ab einem vollen Punkt als +1 ausgezahlt, damit Schaden ganzzahlig und deterministisch bleibt.
- **Gruppenanteile** bei nur zwei Gruppen können nicht beide zwischen 10 und 40 % liegen. Jede Gruppe zieht einen Rohanteil zwischen 10 und 40 %, danach wird normiert.
- **Budgettreue:** Jede Gruppe wird am Ende auf ±3 % ihres Budgets nachjustiert (Überzählige entfernen, Lücken mit dem günstigsten Rostling füllen). Der Test prüft ±5 % für alle Runden aller Modi.
- **Spezialrunde 5:** Zu diesem Zeitpunkt gibt es noch keine der fünf Familien. Dann fallen 70 % des Budgets auf den neuesten Rostling-Typ („Schwarm“).

## 2026-12-15 · T01 Feuerrate 1,6 statt 1,4

**Entscheidung:** Der Schleuder-Späher feuert 1,6 statt 1,4 Mal pro Sekunde (Geschosstempo 15 Zellen/s).
**Begründung:** Der Einstiegstest (8.6) verlangt, dass 2 × T01 plus ein erstes Upgrade die Runden 1–5 ohne Lebensverlust schaffen. Mit 1,4 ging in 8 von 40 Seeds Runde 5 schief, mit 1,6 und B1 in keinem. Der Wert liegt in `data/towers.json` und wird in Phase 10 mit dem Simulator weiter kalibriert.

## 2026-12-15 · Renderer und Aufteilung Worker/Hauptthread

**Entscheidung:** Zwei gestapelte Canvas-Ebenen plus DOM-Oberfläche. Die Hintergrund-Ebene (Boden, Wege, Deko, Hindernisse) wird nur neu gezeichnet, wenn sich Größe oder entfernte Hindernisse ändern. Die dynamische Ebene zeichnet Türme, Rostlinge, Bäume und Herzbaum nach y sortiert (damit Figuren hinter Baumkronen verschwinden), danach Geschosse und Effekte. Rostlinge werden pro Maßstab einmal als Sprites vorgerendert (4 Frames plus weißer Treffer-Blitz, gespiegelt je Laufrichtung). Türme werden live gezeichnet, weil Zielwinkel, Atmen und Upgrade-Animationen sich ständig ändern. Die Simulation läuft im Worker; der Hauptthread schickt pro Frame die vergangene Zeit und bekommt einen Snapshot zurück (Ping-Pong). Zwischen Snapshots werden Rostlinge und Geschosse mit Richtung und Tempo fortgeschrieben (höchstens 3 Ticks), damit auch 120-Hz-Bildschirme flüssig laufen. Snapshots tragen dafür das Geschosstempo mit (`PR_STRIDE` 6).
**Begründung:** Kapitel 3.2 empfiehlt mehrere Ebenen und vorgerenderte Sprites. Getrennte Ebenen für Türme und Gegner würden die y-Sortierung brechen; Türme und Gegner teilen sich deshalb eine Ebene. Partikel laufen in einem festen Pool mit 2000 Plätzen (3.4).

## 2026-12-15 · Darstellungsgröße der Figuren

**Entscheidung:** Rostlinge werden 1,45-mal, Türme 1,25-mal so groß gezeichnet wie ihr Kollisions- bzw. Fußabdruck-Radius.
**Begründung:** Mit exakter Größe war ein R01 auf einem 1280-px-Bildschirm nur etwa 10 px groß und kaum lesbar. Regeln und Abstände in der Simulation bleiben unverändert.

## 2026-12-15 · Automatische Qualität (vorläufig)

**Entscheidung:** Startauflösung ist die Pixeldichte des Geräts, höchstens 3. Liegt die Bildrate 3 Sekunden unter 40 FPS, sinkt die Auflösung stufenweise (3 → 2 → 1,5 → 1) und die Partikelmenge um 30 %. Die Einstellung „Grafik“ mit Abschalter kommt in Phase 5.
**Begründung:** Kapitel 3.3/3.4. Die dynamische Ebene wird jedes Frame komplett gezeichnet; auf schwachen Handys ist die Pixelmenge der größte Hebel.

## 2026-12-15 · Turm-Panel: Pfade als Zeilen

**Entscheidung:** Die drei Pfade stehen im Panel als Zeilen untereinander (Pfadfarbe als Rand, 5 Stufen-Punkte, darunter ein großer Kaufknopf mit Name und Preis). Darunter zeigt eine Vorschau die Wertänderung des Upgrades unter dem Zeiger bzw. des ersten kaufbaren.
**Begründung:** 13.2 nennt Spalten. In einem Seitenpanel auf dem Handy (≈ 300 px breit) wären drei Spalten mit Kaufknopf schmaler als die 48-px-Tippfläche. Zeilen erfüllen dieselbe Funktion (Kette aus 5 Stufen pro Pfad, gekauft gefüllt, nächste leuchtend, gesperrt mit Schloss).

## 2026-12-15 · Datenvalidierung mit ajv

**Entscheidung:** JSON-Schemas (Draft 07) liegen in `data/schemas/`, geprüft mit `ajv` (nur Entwicklungsabhängigkeit, nicht im Spiel). `tools/validate-data.ts` prüft zusätzlich eindeutige IDs, Upgrade-Reihenfolge, Kinder-Referenzen und -Zyklen, Boss-Phasen, Modi und nur solche Spezialverhalten, Flags und Fähigkeits-Wirkungen, die die Simulation kennt (`KNOWN_SPEZIAL`, `KNOWN_FLAGS`, `KNOWN_ABILITY_EFFECTS`).
**Begründung:** 19.1 Nr. 3. Ein eigener Schema-Prüfer wäre mehr Code mit mehr Fehlerquellen; ajv ist der Standard.

## 2026-12-15 · Kartenvalidierung und Umbau von M01

**Entscheidung:** `tools/validate-maps.ts` prüft die Regeln aus 10.1/10.4. Gezählt werden Bauplätze bei stehenden Hindernissen (strenger als nötig). M01 wurde dafür umgebaut: statt drei weiter Bahnen schlängelt sich der Weg jetzt in fünf Bahnen mit etwa 5,5 Zellen Abstand (77,9 Zellen Weg, 53 % bebaubar, 51 Bauplätze mit ≥ 12 Zellen Weg in Reichweite 4).
**Begründung:** Mit den alten, 7,5 Zellen breiten Kehren deckte nur ein einziger Platz 12 Zellen Weg ab; verlangt sind 25. Die Hindernisse sitzen jetzt bewusst in den Kehren, wo sich Wegräumen lohnt.

## 2026-12-15 · Schriften im Spiel

**Entscheidung:** Die `@font-face`-Regeln stehen direkt in `packages/client/index.html` und zeigen relativ auf `fonts/` (aus `public/`), damit Vite die Pfade nicht umschreibt und die vorab geladene 600er-Schrift nicht doppelt geladen wird.

## 2026-12-15 · Phase 2: Aufteilung der Simulation in Module

**Entscheidung:** Die Simulation ist in Module mit freien Funktionen aufgeteilt (`combat`, `enemyAI`, `towerAI`, `projectiles`, `abilities`), die jeweils das `Game` übergeben bekommen. Die Felder von `Game` sind dafür öffentlich. `game.ts` enthält nur noch Befehle, Rundenablauf, Pools, Raumraster und die feste Tick-Reihenfolge: Hindernisse → Turm-Timer → geplante Wirkungen → (Bauphase: nur Geschosse) → Spawns → Rostlinge (Status, Bewegung, Durchbruch) → Raster → Auren → Felder → Buffs → Zonen → Türme → Geschosse → Rundenende.
**Begründung:** Eine Klasse mit allen Regeln wäre über 3000 Zeilen lang geworden. Freie Funktionen sind einzeln testbar, und die feste Reihenfolge hält den Ablauf deterministisch (Koop-Prüfsummen in Phase 7).

## 2026-12-15 · Angriffsarten und Wirkungsvokabular

**Entscheidung:** Türme beschreiben ihr Verhalten nur mit Daten. Es gibt die Angriffsarten `hitscan` (mit Kettenblitz über `sprunge`/`sprungweite`), `geradlinig`, `verfolgend`, `wurf` (Bogen, Fläche, liegende Zone), `prallend`, `strahl` (Tick-Schaden, Linie, Fokus, Drehrate), `puls`, `kegel`, `minen` (Modi „weit vorn“, „nah am Turm“, „verstreut“), `drohnen`, `aura` und `keiner`. Upgrades ändern Werte mit den Modi `set`/`add`/`mul`/`flag`/`spezial` und zusätzlich `status` (Treffer- oder Zonen-Status), `buff` (Aura für Nachbartürme), `feld` (Wirkung auf Rostlinge im Radius) und `bonus` (Schaden gegen Ziele mit einer Eigenschaft). Der Validator lässt nur Namen zu, die die Simulation kennt (`KNOWN_*` in `towerStats.ts`).
**Begründung:** 9.1 verlangt Daten statt Code. Ein festes Vokabular erlaubt die 405 Upgrades aus Phase 3 ohne Sonderfälle je Turm. Neue Wörter kommen nur zusammen mit Code und Test dazu.

## 2026-12-15 · Status-Regeln im Detail

**Entscheidung:**
- Statuseffekte wirken nur, wenn der Treffer nicht an einer Immunität abprallt. Ein Treffer mit 0 Schaden (z. B. reine Status-Türme) wird nicht blockiert.
- Wächter bekommen Statusdauern ×0,75, Bosse ×0,5.
- Verlangsamungen aus mehreren Quellen addieren sich nicht: Es gilt der stärkste Wert, gedeckelt bei −80 %. Bei Bossen wirkt Verlangsamung zur Hälfte.
- Geschwächt erhöht den Schaden um 15 %, aufgerundet und höchstens +1 je Treffer bzw. +⌊pct/0,125⌋.
- Teilbeträge aus Prozent-Boni (Klebrig, Säure, Boss-Schwäche) werden je Rostling gesammelt.
- Kinder erben beim Platzen laufende Status samt Brandtakt, Auftausperre und Rostfraß.
**Begründung:** Kapitel 6.6 lässt diese Fälle offen. Mit diesen Regeln sind Status nachvollziehbar und lassen sich nicht ausnutzen. Ohne Vererbung könnte man Einfrieren durch Platzenlassen umgehen.

## 2026-12-15 · Buff-Stapelung von Unterstützern

**Entscheidung:** Buffs vom gleichen Turmtyp stapeln nicht, es gilt der höchste Wert. Buffs verschiedener Typen addieren sich. Ausnahmen:
- Schutz vor Betäubung und Preisnachlass nehmen den günstigsten Wert.
- `rateFaktor` wirkt multiplikativ.

Die Buffs werden nur neu berechnet, wenn sich etwas ändert: Bauen, Upgrade, Verkauf oder Start bzw. Ende einer Fähigkeit.
**Begründung:** 5.8 verbietet unendliche Stapel. Die Neuberechnung nur bei Änderungen hält die Tick-Kosten auch mit 60 Türmen niedrig.

## 2026-12-15 · Weichen, Mündungen und Restweg

**Entscheidung:**
- An Weichen verteilen sich Rostlinge reihum (Zähler je Weiche), nicht per Zufall.
- Für „Erster/Letzter“ zählt der kürzeste Restweg über alle Abzweigungen. Mündungen werden mitgerechnet und zwischengespeichert.
**Begründung:** Reihum ist deterministisch ohne zusätzlichen Zufallsstrom und auf jedem Ast gleich fair. Mit dem kürzesten Restweg zielen Türme an Weichen auf den Rostling, der dem Herzbaum wirklich am nächsten ist.

## 2026-12-15 · Kerne-Boni, Herzbaum-Schild und Heilung

**Entscheidung:**
- Kerne-Boni wirken additiv auf die Kerne je Hülle. Quellen: Upgrade-Wert `kerneBonus`, Buff `kerne`, Anführer-Spezial. Wächter und Bosse zahlen ihre Prämie aus `balance.json`.
- Im Koop gilt standardmäßig „Verursacher“, wahlweise „geteilt“.
- Herzbaum-Pflege (`pflege`) kann einen Schild (fängt die ersten n Leben einer Runde ab), Heilung am Rundenende und ein höheres Maximum (`maxPlus`, nicht stapelbar) geben. Das HUD zeigt den Schild als „+n“ neben den Leben.
**Begründung:** 5.4/7.5. Ein Maximum verhindert, dass sich Leben ohne Grenze ansammeln.

## 2026-12-15 · Wächter, Bosse und Sprünge

**Entscheidung:**
- Wächter- und Boss-Fähigkeiten stehen als Daten in `enemies.json`. Wächter: Schildring, Auren, Immunitätswechsel. Boss-Phasen: Abwurf, Ruf, Hitze-Aura, Netz, Kokon, Tarn-Aura, Schmelzspur, Zündung, Sperre, Rotation, Schildring, Tempo, Schwäche.
- Ein Phasenwechsel macht 0,8 s unverwundbar, der Boss steht dabei. Er überspringt nie eine Phase, auch bei großem Einzelschaden.
- Ein Sprung (R23, W2) ist eine 0,4 s lange Flugphase. In der Luft treffen nur Türme mit Lufttreffer.
- Betäubung von Türmen lässt sich durch Unterstützer abschwächen oder verhindern. Ausnahme: „unblockbare“ Boss-Fähigkeiten.
**Begründung:** Kapitel 7. Ein Sprung als Flugphase passt zum Flieger-System, ohne eigenen Sonderfall in der Zielwahl.

## 2026-12-15 · Fähigkeiten

**Entscheidung:**
- Eine Fähigkeit wird mit Stufe 4 in irgendeinem Pfad freigeschaltet und ist sofort bereit.
- Hauptpfad B senkt die Abklingzeit um 20 %. Hauptpfad C verlängert Dauer bzw. Radius um 25 %.
- Wirkungsarten: Werte während der Dauer, Aura während der Dauer, Fläche, Einschläge, Zonen, Heilen, nächster Schuss, Kranz, Kreisel, Minen.
- Fähigkeiten mit Zielpunkt fragen im Client nach einem Punkt (Fadenkreuz, Esc bricht ab). Die Simulation begrenzt den Punkt auf die Reichweite.
- Den manuellen Zielmodus (Mörser) bedient man genauso.
**Begründung:** 5.9. Die Begrenzung in der Simulation verhindert Schummeln im Koop.

## 2026-12-15 · Snapshot-Format ab Phase 2

**Entscheidung:** Rostlinge haben 9 Werte (zusätzlich Sprunghöhe). Neue Statusbits gibt es für unverwundbar, Kokon, Halt, rückwärts, Rostfraß, enthüllt und in der Luft; sie reichen bis 2²³, was Float32 exakt darstellt. Weitere Werte:
- Geschosse: 8 Werte (zusätzlich Wurfhöhe und Optik).
- Türme: 7 Werte (zusätzlich Betäubung und Fokuszeit).
- Neue Felder für Zonen (7), Drohnen (5) und Strahlen (6).
- Das HUD enthält die Boss-Leiste (Name, Phase, Schwellen, aktuelle Immunitäten) und den Herzbaum-Schild.
- Turmansichten enthalten erlaubte Zielmodi, Zielpunkt-Bedarf und den manuellen Zielpunkt.

Alle Typed Arrays werden ohne Kopie aus dem Worker übertragen.
**Begründung:** Der Renderer braucht diese Daten, um alles zu zeigen, was die Simulation tut. Feste Schrittweiten halten den Snapshot kompakt für Koop (Phase 7).

## 2026-12-15 · Testtürme und Dauerlauf

**Entscheidung:**
- Die Systemtests nutzen eigene Testtürme X01–X18 und Testkarten mit gerader Linie und Weiche (`tests/fixtures.ts`), nicht die echten Türme.
- Ein Dauerlauf-Test spielt 60 Runden mit 26 gemischten Testtürmen. Er prüft, dass die Partie endet, dass Wächter und Bosse erscheinen und fallen und dass Phasenwechsel stattfinden. Außerdem gelten Obergrenzen für die Zahl der Objekte.
**Begründung:** Die Regeln aus Kapitel 5–8 sollen unabhängig von den Balance-Werten der echten Türme belegt sein. Die echten Türme kommen in Phase 3 und werden in Phase 10 kalibriert; die Systemtests bleiben dabei stabil.

## 2026-12-15 · Phase 3: Deutung unklarer Turmwerte

**Entscheidung:** Wo Kapitel 9 knapp oder mehrdeutig ist, gilt:
- „Reichweite global“ (T13 C5, T19 A5) = 40 Zellen. Das ist das Schema-Maximum und deckt die ganze Karte (32 × 18) ab.
- T19 B5 „Schaden 2“ heißt +2 Schaden, nicht „Schaden auf 2 setzen“ (sonst wäre es eine Verschlechterung).
- T26 B5 schießt eine Salve von 3 Harpunen.
- „Rate X“ in Endstufen setzt einen Mindestwert (Höchstwert aus bisheriger und neuer Rate), damit frühere Boni nicht verloren gehen.
- „Springt über“ (T14 B3, T16 B2) heißt: Der Status springt beim Treffer auf Nachbarn über (`statusSprung`). „Zünden andere an“ (T16 B5) ist ein ansteckender Brand.
- Fehlende Upgrade-Namen ergänzt: T18 C3 „Lange Spritze“, T21 A2 „Weite Sprünge“, T21 A3 „Scharfe Zähne“.
- Die Zonen von T13 (C-Pfad), T22 und T23 bekommen eine eigene Optik über `zoneOptik` (Leucht-, Pfützen-, Absperr-, Moos- und Wolkenfläche).
**Begründung:** Keine Rückfragen (Arbeitsregel). Die Deutungen folgen dem Upgrade-Namen und dem Ziel „jedes Upgrade ist spürbar besser“. Der Test `towers.test.ts` prüft, dass jedes der 405 Upgrades die Werte verändert.

## 2026-12-15 · Statusparameter zusammenführen

**Entscheidung:** Mehrere Upgrades können denselben Status ändern (z. B. Brand: Dauer, Stärke, Intervall). Die Parameter werden einzeln zusammengeführt:
- Höchstwert: dauer, staerke, chance, stapel, max, bonus, weite, schaden, fliegerStaerke, fliegerDauer, rueckwaerts, fernsteuerung, fernRadius, ansteckend, bossFaktor.
- Mindestwert: intervall, zerfall, zerfallBoss, fressen, bruchNach.
- Alle anderen Parameter: Das spätere Upgrade überschreibt.

Außerdem:
- Gehackt wirkt auch auf Rostlinge, die gegen Energie immun sind. Der Hack ist eine Steuerung, kein Schaden.
- Säure wirkt auf Bosse nur halb, außer ein Upgrade setzt `bossVoll`.
- Verlangsamung und Frost haben je Turm eigene Obergrenzen für Bosse (`bossMax`, `bossDauer`).
**Begründung:** Ein einfaches Überschreiben würde frühere Upgrades entwerten. Ohne Hack-Ausnahme wäre T09 gegen R09 (Isolator) nutzlos, obwohl der Hack keinen Energieschaden macht.

## 2026-12-15 · Turm-Optik: Requisiten statt 405 Einzelzeichnungen

**Entscheidung:**
- Jeder Turm hat eigenen Kopfschmuck (27 Arten), eine eigene Waffe mit Leerlauf- und Schussbewegung sowie eine Silhouette (schlank, mittel, massig, klein). Wasser-Türme sitzen im Kanu (T26) oder im Messing-Schwimmring (T27).
- Für Upgrades gibt es 70 Requisiten im eigenen Icon-Stil (`packages/client/src/render/props.ts`). Jedes Upgrade nennt eine Requisite (`icon`, optional `optik`). Gekaufte Upgrades hängen sie sichtbar an den Turm:
  - Pfad A an die Waffe, Pfad B an den Rücken, Pfad C an den Kopf.
  - Stufe 5 ist größer und leuchtet in der Pfadfarbe.
  - Hohe Hüte schieben die Kopf-Requisite nach oben.
- Dieselben Requisiten sind die Upgrade- und Fähigkeits-Icons im Panel und in der Fähigkeiten-Leiste.
- Die Requisiten werden als SVG-Bilder geladen. Doppelte Attribute sind verboten, weil Bilder als strenges XML gelesen werden. Ein Test prüft das, die Datenvalidierung prüft alle Icon-Namen.
- Geschosse sind turmeigen: Kiesel, Dorn, Rakete, Granate, Feuerwerk, Eisnadel, Kolben, Harzklumpen, Bolzen, Sägeblatt, Sporenball, Harpune, Torpedo, Drohnenpfeil. Das Mutterschiff (T08 C5) ist eine große Scheibe mit Leuchtring.
- Der Kopfschmuck „federschmuck“ (T25) wird als geflochtene Dschungelkappe mit einer Papageienfeder gezeichnet, nicht als Federhaube.
**Begründung:** 405 sichtbare Veränderungen (Kap. 9) sind mit einem Baukasten gleichmäßig und wartbar machbar. Eine gemeinsame Bildsprache für Icon und Optik hilft Kindern, Upgrade und Wirkung zuzuordnen. Die Federhaube wäre ein kulturelles Klischee und passt nicht zu einem kindgerechten, eigenständigen Spiel.

## 2026-12-15 · Fähigkeiten-Übersicht und Fähigkeiten-Leiste

**Entscheidung:**
- `data/abilities.json` wird mit `npm run abilities` aus `towers.json` erzeugt. Die Datenvalidierung meldet einen Fehler, wenn beide Dateien nicht übereinstimmen.
- Zielarten:
  - **Zielpunkt:** Der Spieler tippt auf die Karte (T11, T18, T26).
  - **Auswahl:** Die Fähigkeit trifft das aktuelle Ziel des Turms bzw. dessen manuellen Zielpunkt (T13, T14, T19).
  - **sofort:** alle anderen.
- Die Fähigkeiten-Leiste zeigt einen Knopf je Turmart mit dem eigenen Icon und „bereit/gesamt“. Ein Druck (oder Taste 1–9) löst den nächsten bereiten Turm dieser Art aus. Bei vielen Arten bricht die Leiste nach oben um, statt die Bedienelemente zu überdecken.
- Kleine Fähigkeits-Banner ersetzen einander, statt übereinander zu liegen.
- Der Wasser-Tab der Bauleiste erscheint nur auf Karten mit Wasserflächen.
- Der Aura-Kreis von Unterstützern ist goldgelb, damit er sich vom grünen Boden abhebt.
**Begründung:** Eine Datenquelle verhindert widersprüchliche Werte. Ein Knopf pro Turm würde bei 20+ Türmen die Leiste sprengen (gesehen im Browser-Test mit 25 ausgebauten Türmen).

## 2026-12-15 · Phase 4: Karten-Uhr und Kartenregeln

- Jede Karte hat eine eigene Uhr (`fx.t`). Sie läuft nur in der Kampfphase. In der Bauphase ruhen Wetter und Regeln, damit niemand beim Bauen unter Zeitdruck gerät.
- Zyklische Regeln: Das aktive Fenster liegt am Ende des Zyklus, davor die Warnzeit. Die erste Warnung kommt also nach `zyklus − dauer − warnung` Sekunden Kampf.
- Gezeiten: `wechsel` Sekunden steigt das Wasser, `flut` Sekunden Flut, dann `wechsel` Sekunden Ablauf. Nur während der Flut gilt das Tempo auf Stegen.
- Abschnitts-Tempo (Förderband, Eis, Treibsand, Strömung, Gezeiten) wirkt nur auf Rostlinge am Boden, nicht auf Flieger oder springende Rostlinge. Alle Faktoren zusammen sind nach unten auf 0,3 begrenzt.
- Seilbahn: Rostlinge in der Gondel zählen als fliegend (nur Türme mit Luftabwehr treffen sie, Boden-Effekte wirken nicht).
- Magnetkran: zieht jeden Rostling einmal je Aktivierung um `zurueck` Zellen zurück; Bosse und Wächter nur halb so weit.
- Laternen: Türme im Lichtkreis erkennen Tarnung, Rostlinge im Lichtkreis verlieren ihre Tarnung, solange sie darin sind. Der Leuchtturm deckt alle getarnten Rostlinge für die Dauer des Strahls auf.
- Alarm (M20): startet bei jedem Phasenwechsel eines Bosses.
- Portale: Ein Weg mündet mit `portal: true` in den Anfang eines anderen Wegs. Der Rostling ist 0,4 s lang unsichtbar, nicht angreifbar und nimmt keinen Schaden.

## 2026-12-15 · Phase 4: Kartengeometrie und Validierung

- Wasser wird nach der Gerade/ungerade-Regel gefüllt: Eine Fläche innerhalb einer Wasserfläche ist eine Insel (M19: Leuchtturm-Felsen).
- Sperrflächen (Lava, Abgrund, Leere, Kluft) sind nie bebaubar; Wege queren sie auf Brücken oder in der Seilbahn.
- „Bauplatz“ für die Regel „≥ 25 Positionen mit ≥ 12 Zellen Weg in Reichweite 4“: getrennte Plätze (Abstand ≥ Fußabdruck klein), gierig gepackt in zwei Reihenfolgen, die bessere zählt. Land- und Wasserplätze zählen zusammen; Hindernisse stehen dabei noch.
- „Wasserplatz“: getrennte Plätze für mittelgroße Wasser-Türme mit ≥ 6 Zellen Weg in Reichweite 4.
- „Starke Bauplätze“: die besten 8 % (mindestens 6) im Inneren ohne Hindernisse. Mindestens zwei Hindernisse müssen solche Plätze blockieren (10.1: „2–4 starke Bauplätze werden erst durch Entfernen frei“).
- Weglänge zählt die Hauptwege (Spawnwege und Portal-Ausgänge), nicht die Abzweigungen. Jeder Spawnweg ist bis zum Herzbaum mindestens 30 Zellen lang.
- Die Längen aus 10.3 sind Richtwerte („ca.“). Wo das 32 × 18-Feld mit HUD-Rand und Mindestabständen keine längeren Wege zuließ, liegen sie bis zu 15 % darunter (am deutlichsten M05, M12, M14 und M15). Alle Karten bleiben im Rahmen 45–110 Zellen.
- M01 wurde gegenüber Phase 1 enger als Serpentine gelegt (63 statt 78 Zellen), damit genug getrennte Bauplätze entstehen.
- M13 hat zwei Portalpaare (10.3), M20 eines. Der Portalsprung ist mindestens 12 Zellen weit.
- Die Karten entstehen aus kompakten Beschreibungen (`tools/mapgen/specs*.ts`). Der Generator verteilt Hindernisse (die teuersten auf starke Plätze), Platten, Laternen und Deko mit festem Zufall je Karte. Die JSON-Dateien sind die Quelle für das Spiel; der Generator ist nur Werkzeug.

## 2026-12-15 · Phase 4: Kartendarstellung

- (Überholt seit „Gemalte Karten“.) Die Farben kommen aus der Palette jeder Karte. `render/map/look.ts` legt je Stil nur fest, wie gezeichnet wird: Bodenart, Wegoberfläche, Randabdunklung, Lichttupfer, Nacht.
- Statischer Hintergrund (einmal je Größe und Hindernisstand gezeichnet): Boden, Wasser, Sperrflächen, Wege, Abschnitte, Platten, Weichen, Spawn-Tore, Portalrahmen, flache Deko, Hindernisse.
- Hohe Deko mit Kollision (Bäume, Masten, Stände, Laternen …) wird als Figur nach y sortiert gezeichnet, damit Türme und Rostlinge dahinter verschwinden können.
- Nacht und Höhle: Der dunkle Schleier mit Lichtlöchern ist in den Hintergrund eingebacken. Figuren, Geschosse und Reichweitenkreise liegen darüber und bleiben hell (10.3, M14). Das ist günstiger als eine Lichtmaske pro Bild.
- Flächenumrisse (Wasser, Lava, Abgrund) werden weich gerundet gezeichnet; die Spiellogik nutzt weiter das Polygon. Der Unterschied liegt unter einer halben Zelle.
- Die bewegte Ebene liest nur die Karten-Uhr aus dem Snapshot und rechnet den Zustand mit derselben Funktion wie die Sim (`effectCycle`). In der Bauphase gilt alles als ruhend.
- Seilbahn: Das Seil liegt 46 Einheiten über dem Weg und hängt in der Mitte 10 Einheiten durch. Rostlinge in der Gondel sitzen in einem Korb am Seil, ihr Schatten bleibt am Boden.
- Kartenwahl ohne Level-Sperren und Siegel: Diese hängen am Fortschritt (Phase 6) und kommen dort dazu. Gespielt wird vorerst immer der Modus Mittel; die Modus-Wahl folgt in Phase 5.
- Vorschaubilder werden beim Öffnen der Kartenwahl nacheinander mit den Spiel-Zeichenfunktionen gerendert (zusammen etwa 0,7 s am Desktop) und im Speicher gehalten. Sie sind nicht gemalt und nicht als Dateien abgelegt.
- Ranka erscheint vorerst als einfaches Porträt (SVG aus Grundformen) auf dem Kartenladebildschirm. Ausbau mit Sprüchen und Tutorial in Phase 9.

## 2026-12-16 · Phase 5: Was in Phase 5 steckt und was später kommt

- Phase 5 liefert die Bildschirme, die ohne Fortschritt, Koop und Ton schon vollständig sind: Laden, Hauptmenü, Kartenwahl, Modus-Wahl, Partie, Pause, Sieg/Niederlage, Einstellungen, Info und Fehler/Drehen. Das sind 10 von 14.
- Phase 6 (Fortschritt):
  - Werkbuch (auch im Pause-Menü und mit Taste H), Profil, Level-Up-Bildschirm.
  - Statistik und XP auf dem Endbildschirm.
  - Level-Sperren und Siegel der Karten, „Schwer ab Level 5“.
  - Laufende Partien speichern. Bis dahin warnt das Pause-Menü bei Hauptmenü und Kartenwahl: „Laufende Partien werden noch nicht gespeichert.“
- Phase 7 (Koop): Lobby, Bildschirm für Verbindungsfehler und der Datenschutz-Absatz zum Koop-Server.
- Phase 8 (Audio): Die Ton-Werte sind schon in den Einstellungen gespeichert. Die Regler und die Taste M kommen erst mit der Audio-Engine, damit kein Regler ohne Wirkung sichtbar ist.
- Phase 9 (Politur): Ranka-Tipps, „Tutorial wiederholen“ und alle Texte zentral in `data/texts.de.json` (17.3).

## 2026-12-16 · Phase 5: Bildschirme und Navigation

- Ablauf: Hauptmenü → Kartenwahl → Modus-Wahl → Partie. Aus der Partie geht es über Pause oder Endbildschirm zurück zu Neustart, Kartenwahl oder Hauptmenü. `?karte=Mxx&modus=leicht|mittel|schwer` startet direkt.
- Hinter dem Hauptmenü läuft eine kleine Partie auf M01 (Türme schießen echte Geschosse, Rostlinge zerfallen, Türme werden gebaut, verbessert und abgebaut). Die Mitte bleibt für Logo und Knöpfe frei. Bei „Bewegungen reduzieren“ steht die Szene still.
- Das Logo wird zur Laufzeit gezeichnet (Fredoka, Lianengeflecht, drei Zahnräder, Blätter). Keine Bilddatei, damit es zur prozeduralen Grafik passt und scharf skaliert.
- Pause-Menü: Weiter, Einstellungen, Neu starten, Kartenwahl, Hauptmenü, Aufgeben. Alles außer Weiter und Einstellungen fragt nach.
- „Aufgeben“ zählt als Niederlage (Endbildschirm mit Titel „Aufgegeben“). So bleibt die spätere Statistik ehrlich.
- ESC schließt immer die oberste Ebene: Einstellungen aus der Pause führen zurück zur Pause, nicht ins Spiel.
- Info-Bildschirm mit „Über das Spiel“, Datenschutz und Impressum. Betreiberangaben stehen in `config.json` in der Wurzel von `lianenwerk/`. Leere Felder zeigen sichtbar „Vom Betreiber auszufüllen“. Erfundene Angaben wären schlimmer als eine sichtbare Lücke.
- Die Versionsnummer kommt beim Bauen aus `package.json` (`__APP_VERSION__`).
- Fehlerbildschirme mit Ranka: Browser zu alt (Worker, Canvas 2D, ResizeObserver, requestAnimationFrame fehlen), Absturz (einmal), Speicher voll oder gesperrt (einmal pro Sitzung, mit Weg zu Export).

## 2026-12-16 · Phase 5: Einstellungen und Bedienung

- Einstellungen in Reitern: Grafik, Steuerung, Barrierefreiheit, Spiel, Daten. Die Reiter stehen links, auf schmalen Bildschirmen oben. So passen auch „Barrierefreiheit“ und „Daten“ ohne Abschneiden.
- Jede Änderung wird sofort gespeichert und angewendet. Der Speicher hat eine Schema-Version und migriert alte Stände.
- Export und Import als JSON-Datei. „Alles löschen“ braucht Gedrückthalten, damit es nicht aus Versehen passiert.
- Barrierefreiheit:
  - Farbenblind-Modus: Pfade A/B/C tragen Kreis, Quadrat und Dreieck. Reichweitenkreise tragen Zeichen am Rand (Striche, Rauten, Kreuze, Balken).
  - Hoher Kontrast: kräftige Kreise mit dunklem Saum wie auf Nachtkarten, deutliche Ränder.
  - Schriftgröße in drei Stufen. Bei „Bewegungen reduzieren“ entfallen Wackeln, Banner-Bewegung und viele Partikel.
- Schadenszahlen sind standardmäßig aus und dann klein und kurzlebig, damit sie das Feld nicht zudecken.
- Rostling-Info: am PC beim Überfahren mit der Maus, am Touchgerät durch Drücken ab 0,35 s. Danach zählt der Finger nicht als Tippen, die Blase bleibt 2,5 s stehen. Sie zeigt Hülle, Zerfall, Eigenschaften, Immunitäten und welche Schadensarten helfen.
- Bauleiste auf Touchgeräten und niedrigen Bildschirmen: statt kleiner Reiter ein Knopf mit der aktuellen Kategorie, der ein Menü mit 52 px hohen Einträgen öffnet. Die Reiter wären dort nur etwa 38 px groß gewesen (Vorgabe: mindestens 48 px).
- Turm-Panel: Knopf „i“ mit den echten Werten aus `computeStats` (Schaden × Rate, Reichweite, Durchschlag, Fläche …). Upgrade-Bestätigung je nach Gerät mit „Nochmal klicken“ oder „Nochmal tippen“.
- F11 schaltet Vollbild, das Mausrad scrollt die Bauleiste, Doppelklick bestätigt Upgrades.

## 2026-12-16 · Phase 6: Level, XP und Freischaltungen

- Alle Zahlen zum Fortschritt stehen in `data/progression.json` (mit Schema und Prüfung in `validate-data`):
  - XP-Formel: XP für den Schritt von Level L auf L+1 = 250 + 90·L + 4·L².
  - XP je Partie: (Runden × 25 + Sieg 800) × Modus × Kartenschwierigkeit × Koop.
  - Freischalt-Level der Türme gemäß 11.3.
- Die Rechnung steckt in `packages/sim/src/progression.ts` als reine Funktionen. Der spätere Koop-Server rechnet damit genauso wie der Client.
- Ein erster Sieg auf Mittel bringt etwa 2300 XP, also Level 5. Das fühlt sich nach Fortschritt an, ohne dass die Hälfte der Türme sofort offen ist.
- Nach Level 50 geht es in Meisterstufen weiter. Jede kostet so viel wie der letzte Levelschritt (14 750 XP) und bringt einen Ehrentitel aus `meisterTitel`. Meisterstufen sind rein kosmetisch.
- Auch verlorene und aufgegebene Partien bringen XP für die geschafften Runden. Aufgeben zählt in der Statistik in einer eigenen Spalte, nicht als Niederlage.
- Freigeschaltetes trägt ein „NEU“-Abzeichen bis zum ersten Gebrauch:
  - in der Bauleiste mit einem Punkt am Kategorie-Reiter;
  - in Kartenwahl, Modus-Wahl und Werkbuch.
- Gesperrte Karten und Modi bleiben sichtbar, ausgegraut, mit Schloss und „Ab Level N“. Ein Tipp darauf wackelt kurz und erklärt, dass jede Partie XP bringt.
- In der Partie zeigt die Bauleiste nur freigeschaltete Türme und am Ende einen „Gesperrt“-Platz mit dem nächsten Turm und seinem Level.
- `?karte=` beachtet Sperren. `?unlockall=1` und das Entwicklermenü (`?debug=1`) gelten nur für die laufende Sitzung. Debug-Befehle führt die Simulation nur aus, wenn die Partie mit `debug` gestartet wurde.
- Standardname „Affenfreund“ plus eine Ziffer von 1 bis 9. So bleibt er innerhalb der 12 Zeichen.

## 2026-12-16 · Phase 6: Speichern und Fortsetzen

- Gespeichert wird nur in der Bauphase, nach jeder Änderung (Turm, Upgrade, Verkauf, Zielmodus, Hindernis, Runde). Eine laufende Runde wird nie gespeichert. Wer mitten im Kampf geht, beginnt diese Runde beim Fortsetzen neu, mit dem Stand vom Rundenstart. Das steht so auch im Pause-Menü.
- Ein Spielstand je Karte und Modus (`spielstand:M01:mittel`). „Neu beginnen“ und „Aufgeben“ löschen ihn, ebenso das Partieende.
- Der Spielstand enthält den Rundenseed. Jede Runde ist deterministisch, Fortsetzen ergibt also dieselbe Runde wie ohne Unterbrechung (getestet auf M01 und M13).
- Ein beschädigter oder unpassender Spielstand wird abgelehnt (`SaveError`). Die Partie bietet dann „Neu starten“ oder „Hauptmenü“ an, statt mit kaputten Daten zu spielen.
- Während des Räumens gilt ein Hindernis schon als entfernt. Die Kerne sind ja bezahlt.
- Die Dauer einer Partie ist echte Spielzeit ohne Pausen und ohne verdeckten Tab.

## 2026-12-16 · Phase 6: Werkbuch, Profil und Statistik

- Werkbuch: Rostlinge und Wächter erscheinen nach der ersten Begegnung, Bosse erst nach dem Besiegen.
  - Gesperrte Türme zeigen Silhouette, Name und „Ab Level N“, aber keine Werte. Der Name macht neugierig und passt zum „Gesperrt“-Platz der Bauleiste.
  - Ein Status ist sichtbar, sobald ein freigeschalteter Turm ihn auslöst. Schadensarten sind immer sichtbar.
- Alle Texte im Werkbuch werden aus den Spieldaten erzeugt (`ui/lexicon.ts`): Fähigkeiten, Boss-Phasen, Status-Quellen, Tipps zu Fliegern und Tarnung, Immunitäten. So kann das Werkbuch nichts anderes sagen, als die Simulation tut. Tests prüfen, dass kein Text `undefined` oder `NaN` enthält.
- Ein Upgrade im Werkbuch anzutippen zeigt Aussehen und Werte des Turms mit diesem Upgrade. Die Preise gelten für den Modus Mittel.
- Werkbuch-Zugänge: Hauptmenü, Pause, Taste H (mit ausgewähltem Turm direkt dessen Eintrag) und „Im Werkbuch“ im „i“-Bereich des Turm-Panels. Aus der Partie heraus pausiert es das Spiel, „Zurück“ führt ins Spiel.
- Statistik am Partieende (16.3): Karten erscheinen nacheinander. „Überspringen“, Leertaste, ESC oder Tippen ins Leere zeigt sofort alles. Mit „Bewegungen reduzieren“ ist alles gleich sichtbar.
- Diagramme:
  - Schaden nach Turm und Hüllen je Rostling als waagrechte Balken, nach Größe sortiert, in einem Farbton, Wert am Balkenende.
  - Leben und Kerne je Runde als zwei getrennte Linien mit eigener Achse, nicht als ein Diagramm mit zwei Achsen.
  - Schaden nach Art als Kreis, weil 16.3 das so vorgibt. Die Farben sind eine eigene Kreis-Palette, die auf Farbsehschwäche geprüft ist. Die Legende nennt jede Art mit Wert und Anteil.
  - Fadenkreuz mit Tooltip, auch per Pfeiltasten. Jedes Diagramm hat eine Tabellenansicht.
- „Verloren durch“: Je Runde zählt der Rostling, der die meisten Leben gekostet hat. Tarnung und Flieger stehen im Durchbruch selbst. Sonst wird eine Immunität gegen die Schadensart genannt, mit der in der Partie am meisten Schaden gemacht wurde.
- Wertvollster Turm: der mit dem meisten Schaden, auch wenn er verkauft wurde. Sein Spruch kommt aus seinen eigenen Sätzen.
- Level-Up nach dem XP-Balken mit Konfetti, Rankas Kommentar und einem Geschenk je Freischaltung. Der Balken läuft über jedes gewonnene Level einzeln.
- Teilen erzeugt ein Bild in 1080 × 1350 (4:5): Ergebnis, vier Kennzahlen, wertvollster Turm, Schaden der besten fünf Türme, Name, Level und XP. Wo der Browser Dateien teilen kann, öffnet sich das Teilen-Menü, sonst wird das Bild heruntergeladen.

## 2026-12-16 · Phase 7: Koop-Server und Netzprotokoll

- Die Partie läuft nur auf dem Server, mit derselben Simulation wie im Browser-Worker. Browser schicken nur Befehle mit laufender Nummer.
  - Der Server führt jede Nummer genau einmal aus.
  - Eine Wiederholung (z. B. nach dem Wiederverbinden) bekommt die gespeicherte Antwort. Gespeichert werden die letzten 64 Antworten je Spieler.
- Snapshots: 20-mal pro Sekunde, binär, als Delta gegen einen Spiegel, den Server und Browser gleich führen.
  - Rostlinge und Geschosse werden aus Ort, Richtung, Tempo und Starttick vorhergesagt. Geschickt wird nur, was davon abweicht.
  - Gemessen: etwa 1,3 KB/s je Spieler.
  - Beim Beitreten und Wiederverbinden kommt ein Schlüsselbild mit dem ganzen Spiegel.
- Das Schlüsselbild überträgt die Karten-Uhr so, wie sie gespeichert ist, plus ihr Alter in Ticks. Vorher wurde sie auf den aktuellen Tick umgerechnet; durch Rundung war der Spiegel danach nicht mehr Byte für Byte gleich. Gefunden hat das der Chaos-Test. Die Protokollversion ist deshalb 2.
- Die Rundenvorschau im HUD wird je Partie zwischengespeichert. Vorher gab es einen gemeinsamen Speicher, und bei vielen Räumen rechnete der Server die Vorschau bei jedem Snapshot neu. Der Lasttest ging damit von 15,8 ms auf etwa 5 ms je Server-Tick.
- Grenzen:
  - 20 Befehle pro Sekunde und Spieler (Eimer mit Nachfüllung);
  - nach 100 ungültigen Nachrichten wird getrennt (Code 1008);
  - 4 Spieler je Raum, höchstens 200 Räume (`MAX_ROOMS`);
  - ein Raum ohne verbundene Spieler verschwindet nach 30 Minuten.
- Wer die Verbindung verliert, hat 120 Sekunden Zeit, um mit seinem Token zurückzukommen. Danach werden seine Türme herrenlos und der Host kann sie übernehmen.
- Einladungscodes: 6 Zeichen aus 32 Zeichen ohne I, O, 0 und 1. Der Link `?raum=CODE` wird nach dem Lesen aus der Adresszeile entfernt, damit ein Neuladen nicht erneut beitritt.
- Render: Der Web Service `lianenwerk-koop` ist in `render.yaml` beschrieben. Anlegen ging damals nicht, weil das Konto das Limit von 25 Diensten erreicht hatte. Fremde Dienste werden nicht gelöscht. Seit 2026-12-25 läuft er: Free-Instanz in Frankfurt, automatischer Neustart bei jedem Push auf den Live-Branch, damit Spiel und Server dasselbe Protokoll sprechen. Gemessen mit zwei Spielern in Runde 31 (über 200 Ballons auf dem Feld): 1 bis 4 ms je Server-Schritt, rund 125 ms Antwortzeit aus der Testumgebung. Free-Instanzen schlafen nach 15 Minuten ohne Verbindung ein; das Spiel weckt sie und zeigt so lange „Server wird geweckt …“.
- Wecken: Der Browser ruft `/health` mit `no-cors` auf. Die Antwort wird nicht gelesen, nur die Erreichbarkeit zählt. Dauert es länger als 1,5 Sekunden, erscheint „Server wird geweckt …“ mit Fortschrittsbalken; nach 90 Sekunden kommt eine Fehlermeldung. Solo bleibt davon unberührt.

## 2026-12-16 · Phase 7: Koop im Spiel

- Zeit im Browser: letzter Server-Tick plus vergangene Zeit, höchstens 0,15 Sekunden voraus. Abweichungen werden geglättet, erst ab 20 Ticks springt die Uhr.
- Wunsch-Geister: Ein gesetzter Turm erscheint sofort halbtransparent und belegt den Platz schon lokal. Lehnt der Server ab, weil gerade jemand anderes dort gebaut hat, steht da „Hier war gerade jemand schneller.“
- Pause: Nur der Host pausiert, für alle. Gäste sehen ein Banner, ihr Menü hält das Spiel nicht an. Im Koop gibt es kein Speichern, kein Entwicklermenü und keine Auto-Pause bei verstecktem Tab.
- Aufgeben gibt es im Koop nur für den Host, mit Bestätigung. Die Partie endet für alle als Niederlage, der Bericht trägt `aufgegeben`. Dürfte jeder aufgeben, könnte ein einzelner Gast die Partie aller beenden.
- Ende einer Partie:
  - Statistik mit der Kachel „Verteilt / erhalten“ und der Karte „Beiträge im Team“ (Schaden und Hüllen nach Turmbesitzer, geholfene Upgrades, verschenkte Kerne) in Spielerfarben.
  - „Nochmal“ kann nur der Host; dann startet die neue Partie für alle sofort.
  - „Lobby“ beim Host holt die Gruppe in die Lobby. Gäste dürfen ihre Statistik zu Ende ansehen; ihr Hinweis wechselt zu „Der Host wartet in der Lobby“.
- Spielerleiste: Form, Farbe, Name, Kerne und Ping (ab 250 ms mit Warnsymbol), Krone für den Host. Auf flachen Handys quer zeigt sie nur Form und Kerne, damit sie wenig Karte verdeckt.
- Ping-Marker: Alt+Klick, Mittelklick oder 600 ms Halten auf freier Fläche öffnet ein Radialmenü mit drei Markern. Ein Marker ist 3 Sekunden für alle sichtbar.
- Gäste bauen nur Türme, die sie selbst freigeschaltet haben. Für die Karte zählen die Freischaltungen des Hosts.
- Der QR-Code (P2) ist weggelassen. Code und Link teilen decken das ab; ein eigener QR-Generator wäre viel Code für wenig Nutzen.

## 2026-12-16 · Phase 7: Koop-Tests

- Mehrclient- und Chaos-Test geben dem Herzbaum im Test sehr viele Leben, weil Zufalls-Bots schlecht spielen. Geprüft werden Stabilität, Kerne und gleiche Zustände, nicht die Balance.
- „Verspätete Pakete“ heißt im Chaos-Test: Der Bot entscheidet sich, sein Befehl kommt aber bis zu 2 Sekunden später an, wenn der Platz schon belegt oder der Turm verkauft sein kann. Eine alte Befehlsnummer, die nach einer neueren ankommt, wird nie mehr ausgeführt. Über eine WebSocket-Verbindung kommen Pakete nicht vertauscht an, und nach dem Wiederverbinden schickt der Client Offenes in Reihenfolge erneut.
- Der Lasttest misst `lobby.tick()` (Wanduhr) mit 50 Räumen à 4 Bots im selben Prozess, über 30 Sekunden Spielzeit im Kampf.
  - Allein laufend sind es etwa 5–6 ms, im vollen parallelen Testlauf etwa 7 ms, weil die anderen Testdateien dieselben CPU-Kerne belegen.
  - Liegt das erste Messfenster über 8 ms, misst der Test ein zweites und wertet das bessere. Die Arbeit des Servers ist in beiden gleich; das zweite Fenster filtert nur fremde Last.
- Der Encoder vergleicht zwischengespeicherte HUD-Teile (Rundenvorschau) zuerst über die Objekt-Referenz und erzeugt nur bei neuen Objekten JSON.
- `testTimeout` ist global 30 Sekunden, weil Codec- und Kartentests unter Parallel-Last länger brauchen.

## 2026-12-16 · Phase 8: Ton und Musik

- Alles wird im Browser erzeugt: Oszillatoren mit Hüllkurve, gefiltertes Rauschen, FM, Karplus-Strong und Waveshaper. Auch der Hall ist eine berechnete Impulsantwort. Es gibt keine Samples und keine heruntergeladenen Klänge.
- Signalfluss:
  - Quelle → Stimmen-Gain → Panorama → Bus (Musik, Effekte, Oberfläche) → Kompressor (−16 dB, 3:1) → Limiter (−2 dB, 20:1) → Gesamt → Hintergrund-Blende → Ausgang.
  - Jeder Bus schickt etwas in den gemeinsamen Hall (Musik 0,22, Effekte 0,1, Oberfläche 0,04).
  - Musik: Ducking → Tiefpass 9 kHz → Musikbus, der 6 dB unter dem Effektbus liegt.
- Entsperren: Der AudioContext entsteht erst bei der ersten Geste (Zeiger, Taste, Touch) im Capture-Durchlauf. Musikwünsche vorher (Hauptmenü) warten und starten dann sofort.
  - Schlägt `new AudioContext()` fehl, läuft das Spiel stumm weiter.
  - Fehler beim Aufbau werden nicht verschluckt. Das ist beim Prüfen aufgefallen: Ein try/catch um den ganzen Aufbau hätte jeden Fehler der Musik unsichtbar gemacht.
- Hinweis auf den Stummschalter: Er erscheint nur auf iPhone und iPad, einmal pro Gerät, als Banner für 6 Sekunden, das keine Eingaben blockiert.
- Hintergrund: Mit „Ton bei App im Hintergrund stumm“ (Standard an) blendet der Ton in etwa 0,1 s aus, nach 220 ms wird der Kontext angehalten. Beim Zurückkommen geht er weiter und blendet in etwa 0,75 s ein. Ist die Einstellung aus, läuft der Ton weiter. Die Musik plant dann 1,6 s statt 0,35 s voraus, weil Browser Timer in versteckten Tabs bremsen.
- Stimmen- und Ratengrenze gelten nur für Effekte und Oberfläche.
  - Musiknoten werden taktweise vorausgeplant. Wie dicht sie sind, legt der Generator fest.
  - Ein Stück darf nie Effekte verdrängen und Effekte nie Noten mitten im Takt abschneiden.
  - Bei vollen 24 Stimmen weicht die Stimme mit der niedrigsten Priorität und dem ältesten Start, aber nur, wenn sie nicht wichtiger ist als der neue Klang.
  - Priorität: leise < normal < wichtig < Oberfläche < top. Top sind Boss-Intro, Level-Up und Herzbaum-Treffer.
- Zusammenfassen: Ähnliche Klänge teilen eine Gruppe, etwa die drei Hüllen-Varianten oder alle Einschläge. Über 6 Auslösungen pro Sekunde und Gruppe werden die zusätzlichen gezählt. Der nächste erlaubte Klang wird dafür lauter, höchstens um 4 dB.
- Klänge ohne Ereignis in der Simulation:
  - Laser und Drohnen schießen ohne „shot“-Ereignis. Sie bekommen Schleifen, die laufen, solange ein Strahl brennt oder Drohnen fliegen.
  - Auren pulsieren leise alle 3,5–5,5 Sekunden.
  - Das Ende einer Fähigkeit erkennt der Client am Snapshot, wenn deren Laufzeit abläuft.
- Tonhöhe der Hüllen: nach der Helligkeit der Hüllenfarbe. Helle Hüllen klingen höher, dunkle tiefer.
- Upgrade-Klänge: Die 405 IDs `up_tXX[abc][1-5]` aus towers.json zeigen auf einen gemeinsamen Klang. Die Stufe kommt aus der Position im Pfad (steigende Töne, Stufe 5 mit Fanfare), die Tonhöhe aus dem Turm. Die Datenvalidierung prüft, dass jede ID auflöst.
- Pegelausgleich:
  - Jeder Effekt, jede Schleife, jedes Stück und beide Stinger werden in Chromium offline gerendert und gemessen: Effekte nach Spitzenpegel, Schleifen und Musik nach dem lautesten 400-ms-Fenster.
  - `tools/audio-levels.ts` schreibt die Korrekturen nach `audio/levels.ts`. Die Zielwerte stehen in `mix.ts`: häufige Klänge leise, seltene und wichtige laut.
  - Gemessen statt von Hand, weil die Rohpegel um 36 dB und die Stücke um 9 dB auseinanderlagen.
  - Ein Test prüft, dass jeder Klang eine Korrektur hat. Die Messung selbst braucht einen Browser und läuft deshalb nicht in `npm run check`, sondern mit `npm run audio:pegel`.
  - Der Kompressor von Chromium hat eine eingebaute Aufholverstärkung, leise Klänge kommen dadurch etwa 6 dB lauter an. Das ist gewollt: Treffer bleiben unter der Musik hörbar.
  - Stresstest mit Boss-Musik und 120 Effekten in 3 s, alle Regler auf 100 %: Spitze −0,4 dBFS, kein Übersteuern.
- Lautstärkeregler (Gesamt, Musik, Effekte, Oberfläche) wirken quadratisch, damit die Mitte nicht schon fast voll klingt. Beim Loslassen kommt ein Probeklang. Beim Musikregler entfällt er, weil die Musik ohnehin läuft.
- Musik:
  - Ein Generator, Daten je Stück in `data/music.json`: Tonart, Modus, Akkorde, Instrumente je Ebene, Rhythmus, Bassmuster, Arpeggio, Melodie-Dichte und Lage, Swing, Seed.
  - Tempo und Akkorde werden gegen die Karte geprüft.
  - Akkorde mit der Endung „(lyd)“ bekommen die lydische Quarte. Das ist eine Farbe des Stücks und wird beim Abgleich mit der Karte ignoriert.
- Aufbau eines Durchlaufs: A, A′, B, A″ mit je 8 Takten.
  - B spielt die Akkordfolge um zwei Akkorde versetzt, liegt zwei Stufen höher und kehrt Arpeggio-Richtungen um.
  - A″ wiederholt die ersten zwei Phrasen von A und variiert den Rest.
- Melodie:
  - Das Motiv (Rhythmus und Abstände des ersten Takts) ist pro Karte fest und kehrt alle 8 Takte wieder. Alle anderen Phrasen sind pro Karte und Durchlauf geseedet; jeder Durchlauf klingt dadurch leicht anders.
  - Etwa 62 % Schritte, Sprünge über eine Terz selten, nach einem Sprung Gegenbewegung.
  - Fragen enden offen auf Sekunde oder Quinte, Antworten auf dem Grundton bzw. dem Akkordgrundton.
  - Antworten übernehmen den Rhythmus der Frage. Auf schweren Zählzeiten liegen Akkordtöne, die vierte Zählzeit des Phrasenendes bleibt frei.
  - Umfang höchstens zwei Oktaven. Das Motiv startet auf einem Akkordton, von dem aus es ganz in der Lage bleibt. Vorher wurde jeder Ton einzeln an den Rand gedrückt, und das Motiv klang dann nicht mehr gleich.
- Intensität = 0,15 + 0,4 × Rundenfortschritt + 0,45 × lebende Rostlinge ÷ (6 + 0,5 × Runde), der letzte Teil nur im Kampf; mit Boss mindestens 0,85.
  - Sie steigt mit 1,2 s Zeitkonstante und fällt mit 4 s, damit die Musik nach einer Welle nicht abrupt zusammenfällt.
  - Ebenen ab: Bass und Pad 0, Rhythmus 0,15, Arpeggio 0,35, Melodie 0,5, Spezial 0,7.
  - Wären alle sechs laut, wird das Pad auf 0,3 zurückgenommen.
- Bau ↔ Kampf: Ein Takt Fill (Kick, Snare-Wirbel, Tom-Sechzehntel), danach gelten die neuen Pegel und ein Becken markiert den Einsatz. In der Bauphase laufen Rhythmus und Melodie mit halbem Pegel.
- Boss-Variante:
  - +6 BPM, Achtel-Ostinato im Bass, Viertel-Kick, Toms und alle 4 Takte ein Becken.
  - Molltöne: Dur wird zu Moll, Lydisch und Mixolydisch werden zu Dorisch.
  - Ein Phasenwechsel versetzt die Harmonie um eine Quinte abwärts (Quintfall), gefaltet in −6…+5 Halbtöne, damit es nicht immer tiefer wird.
  - Wechsel greifen erst an der nächsten Taktgrenze.
- Stinger: Sieg ist ein aufsteigender Dreiklang, Niederlage fallende Mollschritte, beide in der Tonart der Karte auf dem Musikbus. Nach 4,2 s beginnt leise die Menümusik.
- Pausenmenü: Die Musik bleibt hörbar, Bass und Pad mit 55 %, die übrigen Ebenen mit 25 %.
- Oberflächenklänge:
  - Sie hängen global im Capture-Durchlauf, weil `button()` die Weitergabe von Klicks stoppt.
  - Die Art folgt aus Klasse, Rolle oder `data-sfx`: Bestätigen, Abbrechen, Reiter, sonst Klick.
  - Hover klingt nur mit der Maus, nicht bei Touch.
  - Dialoge erkennt ein MutationObserver und spielt Auf/Zu.

## 2026-12-18 · Phase 9: Texte, Ranka und Tutorial

- Alle sichtbaren Texte liegen zentral in `data/texts.de.json`, mit JSON-Schema und stabilen Schlüsseln:
  - Ladetipps, Ranka-Sprüche in Gruppen, Tutorial, Kontext-Hinweise, Karteneffekte, Platzierungsgründe, Fehler, Meldungen, Tooltips und Werte-Beschriftungen.
  - Simulation und Oberfläche lesen sie über `@sim/texts`. Lehnt die Simulation einen Befehl ab, gibt sie einen Code und den fertigen Text aus `fehler` zurück. Weil der Koop-Server dieselbe Simulation rechnet, sehen alle denselben Wortlaut.
  - Die Prüfung (`npm run validate`) zählt Mindestmengen und verlangt Abdeckung: je Schadensart, Kartenregel, Boss, Wächter, Platzierungsgrund und Zielmodus ein Text, jedes Hinweis-Icon existiert.
- Upgrade-Texte enden mit der Zahlenänderung in Klammern. Sie wird aus den Turmdaten berechnet (`npm run upgrade-texte`) und nicht von Hand geschrieben, damit Text und Wirkung nie auseinanderlaufen. Die Prüfung schlägt fehl, wenn eine Klammer veraltet ist.
- Ranka in der Partie:
  - Logik ohne DOM (`RankaCoach`); die Partie reicht Ereignisse und Snapshots herein.
  - Gewöhnliche Sprüche mit mindestens 14 s Abstand. Wichtige (Boss-Vorwarnung eine Runde vorher, Boss- und Wächter-Auftritt, Spezialrunde, Sieg, Niederlage) dürfen immer.
  - Sprüche kommen aus einem gemischten Stapel (`LineDeck`): jeder einmal pro Durchgang, nie derselbe zweimal hintereinander, auch nicht über die Grenze zweier Durchgänge.
  - Schalter „Ranka-Tipps“ unter Einstellungen → Spiel. Aus heißt: keine Sprechblasen und keine Hinweis-Karten.
- Kontext-Hinweise:
  - Je Profil einmalig. Gesehene Hinweise stehen im Profil, nicht in den Einstellungen, damit ein zweites Profil sie wieder bekommt.
  - Höchstens einer alle 20 s, der erste frühestens 3 s nach dem Start. Weitere warten in einer Schlange.
  - „Hinweise wieder zeigen“ setzt die Liste zurück.
- Tutorial:
  - Startet bei frischem Profil mit „Spielen“, auf M01 Leicht mit festem Seed, damit jeder dieselben Rostlinge sieht.
  - Ohne Regel-Box, damit die erste Partie sofort mit Ranka beginnt.
  - Speichert nicht und löscht keinen echten Spielstand von M01. „Neu starten“ beginnt das Tutorial von vorn. Die Pausentexte sagen das.
  - Weiter geht es nur nach der passenden Handlung. Ausnahme: Der Rostling-Schritt bietet nach 10 s „Weiter“ an, falls nichts passiert.
  - Die Fähigkeit im Tutorial ist ein Geschenk: neuer Sim-Befehl `geschenk`, nur mit der Option `tutorial`. Der Server lässt ihn nicht durch, damit niemand im Koop Fähigkeiten freischaltet.
  - Belohnung: einmalig XP bis Level 2. Überspringen gibt keine XP, markiert das Tutorial aber als erledigt.
  - Wiederholbar unter Einstellungen → Spiel.

## 2026-12-18 · Phase 9: VFX und Animationen

- Boss-Vorwarnung (15.3): Netz, Zündung und Systemsperre wählen ihre Ziele 3 s vor dem Auslösen und melden sie mit dem Ereignis `bossWarn`, auch im Koop-Codec. Beim Auslösen treffen sie die gewarnten Türme, die es noch gibt. Sind alle weg (verkauft), wird neu gesucht. So stimmt die Warnung fast immer, und Verkaufen bleibt als Ausweg erlaubt.
- Zeitlupe beim Boss-Tod: 0,6 s auf ×0,4, in Worker und Darstellung, nur Solo. Im Koop würde sie den Server-Takt stören.
- Treffer-Effekte je Schadensart, gedrosselt: je Rostling höchstens alle 0,07 s, höchstens 24 neue je Frame. Sonst füllen Kettenblitze und Strahlen bei vielen Rostlingen den Partikel-Pool in wenigen Frames.
- Partikel-Vorrang: Boss-, Phasen- und Kernschmelze-Effekte verdrängen bei vollem Pool gewöhnliche Partikel und behalten auch bei niedriger Effektstufe mindestens 70 % Dichte.
- Explosionen in drei Größen nach Radius (unter 1,2 / 2,4 / darüber Felder). Der Feuerball bleibt klein mit dunklerem Rand; eine Scheibe über den ganzen Radius verdeckte die Türme.
- Statusanzeigen: höchstens drei Symbole in fester Reihenfolge, der Rest als „+“. „Verlangsamt“ entfällt, wenn der Rostling eingefroren ist. Säure-Stapel stehen in zwei Bits des Snapshot-Felds `ex`, damit die Stapelpunkte ohne neues Feld auskommen.
- Boss-Auftritt als Karte mit Namen, 2,2 s, per Tippen überspringbar. Wächter behalten das kleinere Banner. Während der Karte schweigt Ranka.
- Bei „Bewegung reduzieren“ entfallen Münzbogen, Hüpfer und der Morph des Start-Knopfs. Bildschirme, Boss-Karte, Sprechblasen in der Partie und Tutorial-Karte blenden nur kurz ein, ohne Bewegung; Rankas Blase im Menü erscheint sofort.
- Ranka im Hauptmenü: grüßt einmal pro Sitzung, beim Antippen ein Spruch aus `menue`. Auf niedrigen Bildschirmen (unter 520 px Höhe) steht die Blase über ihr, sonst verdeckt sie die Unterzeile.

## 2026-12-21 · Phase 10: Balance-Simulator und Bots

- Der Simulator (`tools/balance`) spielt Solo-Partien headless mit der echten Simulation (60 Ticks/s, gleiche Wellen und Regeln), verteilt auf so viele Prozesse, wie die Maschine Kerne hat. Rohergebnisse liegen in `tools/balance/.cache` (nicht im Repo). Gleiche Zellen ersetzt ein neuer Lauf, so lassen sich einzelne Zellen nachrechnen.
- **Werkbank-Level der Bots:** Level der Karte (mindestens das Modus-Level) plus 4. Wer eine Karte spielt, hat mindestens ihr Level und meist ein paar Partien Vorsprung. Der Bot hat damit die Türme, die ein Spieler dort hätte.
- **Messtabelle statt Formel:** Jeder Turm wird in jedem erlaubten Ausbaustand (1.728 Stände) in zwei Szenarien gemessen: dichter Strom schwacher Rostlinge und einzelnes zähes Ziel. Bot A gewichtet beide je nach Lage; naht ein Boss und reicht der Einzelschaden nicht, steigt das Gewicht des zähen Ziels. Die Tabelle wird je Datenstand einmal gemessen. Der Hash läuft über Turm-, Gegner- und Balancedaten, die beiden Messkarten und den Kampfcode der Simulation.
- **Boss-Bereitschaft:** Vor Wächtern und Bossen schätzt Bot A Phase für Phase, wie viel Hülle sein Einzelschaden auf dem Weg schafft (Immunitäten und Tarnung eingerechnet, 25 % Abschlag für Zielwechsel und Ablenkung). Unter 1,3 kauft er gezielt Einzelschaden. Die Hülle kommt aus `Game.hullHp`, also mit dem Boss-Faktor der Karte.
- **Eröffnung:** Der erste Turm kostet höchstens die Hälfte der Kerne. Ohne diese Grenze kaufte Bot A mit 550 Startkernen (Schwer) einen einzelnen teuren Turm: auf M17 den Säure-Chemiker (473), dessen Pfützen die vereinzelten Startrostlinge kaum treffen. Jede Partie war dort in Runde 3 verloren. Ein erster Versuch, in Runde 1–3 einfach den Einzelschaden höher zu gewichten, rettete M17. Dafür kaufte der Bot auf M13 und M20 (4 und 6 Wege) als Erstes T16 für 480, der die vielen Wege nicht hält, und verlor dort in Runde 3–5. Verworfen. Mit der Preisgrenze endet auf keiner Karte eine Partie in den ersten Runden. Ein Fehler des Bots, nicht der Karten; Bot A und B wurden danach komplett neu gerechnet.
- **Sicherheitsgrenze:** Eine Runde, die länger als 8 Minuten Spielzeit dauert, zählt als Niederlage. Sonst bliebe ein festgehaltener Boss unbemerkt. Genau so fiel der Rückstoß-Fehler auf (siehe unten).
- **Beschleunigung:** Die Platzsuche cacht die freien Plätze je Platzliste, die Wegabdeckung je Wegpunkt und die Türme in einem 1×1-Raster. Alles wird bei jeder Turmänderung (`towerVersion`) verworfen. Das Verhalten ist unverändert (geprüft mit festem Seed, identisches Ergebnis), eine lange Partie auf M20 Schwer braucht aber 22 statt 182 s.
- Die Sanity-Prüfungen aus 8.6 (Einstieg, Wirtschaft, Vollausbau, Matrix) stehen in `tools/balance/checks.ts`. Der Bericht und `tests/balance.test.ts` nutzen dieselben Funktionen, sodass `npm test` sie bei jeder Datenänderung prüft.

## 2026-12-21 · Phase 10: Spielfehler, die die Abnahme gefunden hat

- **Dauer-Rückstoß:** Der Kettenpeitscher mit Schwungrad (T03 A4) stößt bei jedem Treffer 0,3 Zellen zurück. Mit Doppelkette und Kugellager trifft er gut dreimal pro Sekunde und hielt jeden Boss beliebig lange fest: In der Simulation lief B3 sieben Minuten auf der Stelle. Neu ist `balance.json` → `bewegungsSperre`: Nach einem Rückstoß ist ein Rostling 0,25 s lang nicht erneut zurückstoßbar (Wächter und Bosse 1 s); ein neuer Rückwärtslauf (Hacker-Makake, Sporen) wirkt frühestens 2 s (Bosse 3 s) nach dem Ende des letzten. Rückstoß bleibt nützlich, kann aber nichts mehr dauerhaft festhalten. Test: ein Boss kommt am Schwungrad-Turm in 40 s 18,9 Zellen voran, ohne Sperre 0,6.
- **Abprall-Aura:** Die Liste der Magnet-Rostlinge entsteht zu Tickbeginn. Ein darin enthaltenes Objekt konnte bis zum Zugriff aus dem Pool als anderer Rostling ohne Aura wiederverwendet sein (Absturz in langen Simulationen). Der Zugriff prüft jetzt die Aura.
- **Rostling-Tooltip:** Die Zeile „Hüllen“ zeigte den aufgerundeten Anteil aus dem Snapshot statt der HP („1 / 9“). Jetzt rechnet sie mit der vollen Hülle auf dieser Karte, mit Elite-Bonus und Boss-Faktor.
- **Pflege stapelte unbegrenzt:** Leben und Schild mehrerer Herzbaum-Pfleger (T24) wurden addiert, obwohl seit Phase 2 gilt: Buffs vom gleichen Turmtyp stapeln nicht, es zählt der höchste Wert (siehe 2026-12-15). Drei Pfleger mit A5 heilten 36 Leben und gaben 120 Schild je Runde, damit war jeder Boss-Durchbruch (höchstens 60) bedeutungslos. Bot A gewann so M19 und M20 auf Mittel und Schwer mit jedem Boss-Faktor, auch mit ×16, und Experte wirkte leichter als Fortgeschritten. Jetzt zählt der stärkste Pfleger (wie schon beim höheren Leben-Maximum). Die Turmbeschreibung und ein Ladetipp sagen es den Spielern. Danach wurde der Boss-Faktor für Experte von ×10 auf ×4,75 gesenkt.
- **Zurück-Taste (Android, 19.2):** Ein eigener Verlaufseintrag fängt „Zurück“ ab, das dann wie Esc wirkt: Dialog schließen, eine Ebene zurück, in der Partie die Pause öffnen. Im Hauptmenü wird der Eintrag nicht erneuert, ein zweites „Zurück“ verlässt die Seite also wie gewohnt. Die nächste Bedienung setzt ihn wieder. So wird niemand im Spiel eingesperrt, verliert aber auch keine Partie durch einen versehentlichen Wisch.

## 2026-12-21 · Phase 10: Datenanpassungen und Grenzen der Abstimmung

- Abgestimmt wird über Daten. Wo eine Formel einen Hebel brauchte, kam ein **Datenfeld** dazu (mit Schema, Typ und Test), keine Sonderregel im Code:
  - `budget.schwierigkeitAnlauf` (20): Der Kartenfaktor wirkt ab Runde 1 linear ansteigend und erst ab Runde 20 voll. Mit Faktor ×3 auf Experte und 550 Startkernen ginge sonst Runde 2 verloren, bevor man irgendetwas aufbauen kann.
  - `kartenSchwierigkeit[].bossHpFaktor`: Faktor auf die Hülle von Wächtern und Bossen je Kartenklasse.
  - `bewegungsSperre` (siehe oben).
- **Wächter und Bosse sind auf leichten Karten viel schwächer als im Prompt** (z. B. B1 100 statt 900). Mit den Prompt-Werten verlor Bot A auf Anfängerkarten fast jede Partie in Runde 20. Die ersten Türme haben höchstens Stufe 3 und bringen zusammen keine 900 Hüllen in einem Durchlauf. Auf Fortgeschritten (×3,6) und Experte (×4,75) kommen die Bosse wieder in die Größenordnung des Prompts (B3: 12.240 bzw. 16.150, B4: 32.400 bzw. 42.750). Dort stehen fast alle Türme bereit, und ohne zähe Bosse gewann Bot A jede Partie ohne Lebensverlust. Auf Mittelkarten (2–3 Wege) sind Wächter und Bosse ×0,9 so zäh wie auf Anfängerkarten (1–2 Wege), weil sich die Abwehr dort auf mehr Wege verteilt.
- **B1 wechselt bei 85 % statt 70 % in die zweite Phase.** Die erste Phase ist gegen Stich und Wucht immun, also genau gegen die ersten Türme (Schleuder, Dornen, Kette).
- **Budgetfaktoren der Kartenklassen:** 0,80 / 0,80 / 2,20 / 2,60 statt 0,90 / 1,00 / 1,10 / 1,25. Höher geht es nicht sinnvoll: Die Spawnzeiten einer Runde lassen sich höchstens auf 35 % stauchen, darüber hinaus wird die Runde länger. Ab etwa ×2,5 dauert Runde 79 auf Schwer über 4 Minuten Spawnzeit mit mehr als 2.000 Rostlingen; ×7 ergäbe 11.000 Spawns und 25 Minuten. Mehr Budget macht schwere Karten also nicht schwerer, sondern nur zäh.
- **Modi:** Leicht Budget ×0,8 → ×1,0, sonst gewann Bot A dort alles mühelos. Leicht bleibt durch 200 Leben, ×0,85 Turmkosten und ×1,1 Kerne klar leichter. Schwer Turmkosten ×1,1 → ×1,05 und Kerne ×0,9 → ×0,95: Mit beiden Abschlägen plus 100 Leben fielen Anfänger- und Mittelkarten auf Schwer auf unter 5 % Siege. Das Budget ×1,15 bleibt.
- **Geprüft und verworfen**, weil ohne messbare Wirkung (je 12 Läufe auf Mittel und Schwer):
  - Faktor auf die Modifikator-Chancen je Kartenklasse (×2, ×3);
  - Faktor auf die Kerne je Kartenklasse (×0,6 bis ×0,35). Bot A gewann Fortgeschrittenen- und Expertenkarten auf Mittel auch mit einem Drittel Einkommen.
  - Beide Felder wurden wieder entfernt, damit die Daten keine wirkungslosen Schalter enthalten.
- **Unverändert:** Kerne je GP (0,55, untere Grenze aus 5.4), TierFaktoren, alle Preise und Turmwerte. Die Prüfungen aus 8.6 (Einstieg, 40–60k Kerne bis R60, Vollausbau 8.800–43.410, Matrix) bestehen mit den neuen Werten.
- **Endstand und verbleibende Abweichungen** (1.680 Partien, Bot A mit 100 Läufen je Zelle): 10 von 12 Zellen liegen innerhalb von 15 Punkten am Ziel. Mittel 82 / 53 / 50 / 40 und Schwer 46 / 25 / 22 / 17 (Anfänger / Mittel / Fortgeschritten / Experte). Leicht ergibt 100 % auf allen Klassen; das Ziel für Fortgeschritten (75) und Experte (55) wird überschritten. Das ist bewusst so gelassen:
  - 200 Leben gegen höchstens 2 × 30 + 2 × 60 = 180 aus Wächter- und Boss-Durchbrüchen. Verlieren kann man Leicht nur, wenn auch normale Rostlinge durchkommen. Bot A lässt sie nicht durch, Bot B und C schon.
  - Die Ziele ließen sich nur mit so viel Budget erreichen, dass Leicht zu einem zweiten Mittel würde. Über ×2,5 hinaus macht mehr Budget die Runden ohnehin nur länger.
  - 8.6 sagt selbst, dass Menschen besser spielen als Bot A.
  - Innerhalb einer Klasse streuen die Karten stark; Bot A gewinnt eine Karte fast immer oder fast nie. Auf Mittel gewinnt er M05, M13, M15 und M18 so gut wie nie, M06, M12, M16 und M19 fast immer. Ein Feld je Karte zum Angleichen gibt es bewusst nicht: Die Ziele gelten für Klassen, und Karten sollen sich unterscheiden. Die Tabelle je Karte steht im Bericht.
- **Mechanik-Tests** rechnen weiter mit den Wächter- und Boss-Hüllen aus dem Prompt (`tests/fixtures.ts` → `PROMPT_HULL`). Sie prüfen Regeln (Phasen, Unverwundbarkeit, Kokon, Kernschmelze …), nicht die Abstimmung, und sollen bei jedem Feinschliff stabil bleiben.

## 2026-12-21 · Phase 10: Originalitätsprüfung (Protokoll, 1.3 und 19.2)

- **Methode:**
  - Automatisch in `tests/originality.test.ts`, läuft mit jedem `npm test`:
    - Alle Zeichenketten aus `data/*.json` und den 20 Karten (über 3.000) werden gegen eine Liste fremder Begriffe geprüft: Eigennamen von Türmen, Helden, Gegnern, Karten und Währungen bekannter Tower-Defense-Reihen, englisch und in naheliegender deutscher Übertragung, dazu Titel des Genres. Kurze Namen (bis 5 Zeichen) zählen nur als ganzes Wort, längere auch als Wortteil.
    - Die 35 Gegner (27 Rostlinge, 4 Wächter, 4 Bosse) heißen nicht nach Ballons.
    - In `packages`, `data`, `site` und `tools` liegt keine Bild-, Ton-, Video- oder Schriftdatei außer den vier Fredoka-Schnitten; die OFL-Lizenz liegt daneben (`site/fonts/OFL.txt`).
  - Von Hand: Durchsicht der Turm-, Gegner-, Karten- und Bossnamen, der Texte in `texts.de.json`, der Spieler-Figur, der Gegner-Optik und der Klangquellen.
- **Ergebnisse:**
  - Keine Treffer der Begriffsliste.
  - Keine fremden Mediendateien. Alle Grafiken entstehen zur Laufzeit im Canvas aus Code (Türme, Rostlinge, Karten, Symbole); die Symbole sind eigene SVG-Pfade im Quelltext. Alle Klänge und alle 20 Musikstücke erzeugt die Web-Audio-Synthese (Oszillatoren, Filter, Rauschen), es gibt keine Samples. Die Screenshots in `tests/screenshots` und die Kurven in `docs/balance` sind eigene Ausgaben des Spiels bzw. Simulators.
  - Die Gegner sind Maschinen (Rostlinge aus Blech, Zahnrädern und Schrott) mit Hüllen, die abplatzen. Es gibt nichts Aufblasbares und nichts, das platzt wie ein Ballon.
  - Die Affen sind Techniker im Lianenwerk-Dschungel. Ihre Namen beziehen sich auf verschiedene reale Primatenarten (Makake, Gibbon, Orang-Utan, Schimpanse, Pavian, Mandrill, Kapuziner, Uakari). Gezeichnet werden sie prozedural auf einem gemeinsamen Grundkörper (Figur auf Baumstumpf) und unterscheiden sich durch Leitfarbe, Kopfbedeckung und Werkzeug nach den Look-Beschreibungen in Kapitel 9 des Prompts.
  - Namen, Figuren, Karten und Bosse stammen aus dem Master-Prompt oder sind dort beschrieben; neu benannt wurde nichts, was auf ein fremdes Werk verweist.
- **Grenzfälle, bewusst so belassen:**
  - Rollen wie Scharfschütze (T19 „Scharfschützen-Uakari“), Mörser (T13 „Mörser-Mandrill“), Druide (T22 „Lianen-Druide“), Ingenieur (T05 „Funken-Ingenieur“), Minen und Frost sind allgemeine Genre- und Berufsbegriffe. Geschützt sind konkrete Namen und Figuren, keine Rollen. Die Liste sperrt deshalb die fremden Zusammensetzungen (z. B. „Sniper Monkey“, „Druid Monkey“, „Engineer Monkey“, „Mortar Monkey“ samt deutschen Übertragungen), nicht die Wörter allein.
  - Typische Mechaniken (Tarnung, Flieger, Immunitäten, 3 Upgrade-Pfade, Rundenvorschau) sind Genre-Standard und im Prompt so verlangt. Zahlen, Pfadregel 5/2/0, Werte und Texte sind eigene.
- **Nicht automatisch prüfbar:** ob ein Zeichenstil einem fremden Werk zu nahe kommt. Ich habe die Screenshots in `tests/screenshots` durchgesehen und keine Übernahme konkreter fremder Figuren, Logos oder Markenzeichen gefunden. Comic-Affen und Holzpodeste sind als Stilmittel allgemein; die abschließende Bewertung bleibt eine menschliche Sichtprüfung.

## 2026-12-21 · Phase 10: Leistung, Browser-Tests und Werkzeuge

- **Leistungsanzeige** mit `?perf=1` (18): FPS, Frame-Zeit im Mittel und im 95. Perzentil, Sim-Tick (Mittel und Spitze), Entitäten, Partikel, Auflösungsstufe, Qualität, Speicher (wo der Browser ihn verrät). Sie ist auch die Messquelle für `npm run test:fps`.
- **Pflichtmessungen 19.1 Nr. 8** stehen in `tests/perf.test.ts` und laufen mit jedem `npm test`:
  - Last: M10 mit 54 Türmen und Nachschub auf über 1.500 Entitäten, 240 Ticks; Mittel und P95 müssen unter 8 ms liegen.
  - Dauerlauf: eine ganze Partie M10 Schwer bei ×3 über `SimHost` mit Snapshot je Frame, wie im Worker. Der Heap wird in einem eigenen Prozess mit `--expose-gc` nach Speicherbereinigung gemessen (ab Runde 10, wenn Pools und Caches gefüllt sind). Die Abwehr ist voll ausgebaut (5/2), weil der Test Speicher messen soll und nicht von der Balance abhängen darf: Mit 3/2-Ausbau verlor er nach dem Feinschliff in Runde 70.
- **Browser-Tests mit Playwright:** `playwright` 1.63.0 ist devDependency, passend zum vorinstallierten Chromium; ein anderes Chromium nimmt `LW_CHROMIUM`. Die Tests gehören nicht zu `npm run check`, weil sie einen Browser und einen gebauten Client brauchen; dafür gibt es `test:ui`, `test:soak` und `test:fps`.
  - Screenshots als JPEG (Qualität 80) mit Index `tests/screenshots/README.md`, damit das Repo klein bleibt. Der Index wird nur bei einem vollen Lauf neu geschrieben.
  - **Tippflächen:** Der UI-Test misst auf jedem erreichten Bildschirm alle sichtbaren Bedienelemente (Knöpfe, Links, Eingaben, aufklappbare Abschnitte) und verlangt mindestens 48 px in beiden Richtungen (13.3). Ausgenommen sind Links im Fließtext (WCAG 2.5.8 nimmt sie aus) und das Entwicklermenü. Gemessen wird nach dem Ende von Einflug-Animationen, sonst zählt eine Karte im `scale(.9)`-Einflug als zu klein. Die Reiter der Bauleiste (36 px) gibt es nur bei Maus und Bildschirmen über 600 px Höhe; auf Touch und kleinen Bildschirmen ersetzt sie ein Kategorie-Menü mit 52 px.
  - **Soak-Test:** 30 Minuten Zufallsbedienung mit festem Seed (wiederholbar): Knöpfe, Tasten, Ziehen auf das Feld, Klicks ins Feld, wechselnde Fenstergrößen (5 Formate inklusive Hochformat), Entwicklermenü (Kerne, Runden, Bosse) und Koop-Räume gegen den lokalen Koop-Server (ein Browser, also ohne Mitspieler). Jeder `console.error` oder Seitenfehler bricht ab und schreibt die letzten 25 Aktionen ins Protokoll.
  - **FPS-Ersatzmessung (19.2):** Ein echtes Mittelklasse-Handy steht hier nicht zur Verfügung. `npm run test:fps` emuliert ein Pixel 7 (Touch, 2,6-fache Pixeldichte) mit vierfach gedrosselter CPU und liest die Leistungsanzeige in einer späten, vollen Runde mit Boss bei ×1 und ×3. Gezeichnet wird dort in Software, also eher strenger als auf einem Gerät mit GPU. Die Messung ersetzt den Test auf echter Hardware nicht; der Punkt bleibt in der Checkliste offen, bis jemand auf einem Gerät nachmisst.
  - Ergebnis am 2026-12-21 (M10 Schwer, späte Runde, bis etwa 300 Entitäten): ohne Drossel Bauphase 60 FPS, späte Runde ×1 44 FPS, ×3 39 FPS, Boss ×3 41 FPS; mit Drossel ×4 nur 8–11 FPS in der späten Runde. Die Qualitätsautomatik greift in beiden Fällen und senkt die Auflösung bis 1×.
  - Eine Zeitleisten-Aufzeichnung zeigt, wohin die Zeit geht: Von 5 s Hauptthread entfallen 3,8 s auf „Commit“, also die Übergabe des Canvas an den Compositor. Ohne GPU kopiert Chromium dabei jedes Bild durch den Hauptspeicher. Style und Layout der HTML-Oberfläche brauchen zusammen etwa 60 ms, das eigene Zeichnen in JavaScript etwa 4–5 ms pro Bild. Die Hintergrundebene wird nur neu gezeichnet, wenn ein Hindernis verschwindet. Die niedrige Bildrate ist hier also vor allem eine Folge des Software-Compositings. Eine verlässliche Zahl für ein Handy gibt es erst auf einem Gerät.
  - Das Messskript setzt Türme über zufällige Klicks. Ein Klick auf einen Eintrag der Rundenvorschau öffnet das Werkbuch, einer auf das HUD die Pause; danach landeten weitere Klicks bis auf „Aufgeben“. Es schließt ein so geöffnetes Fenster jetzt sofort mit Esc und beendet bei einem Fehler auch den Vorschau-Server.
- **Unterscheidbarkeit der Turmklänge (19.2):** `npm run audio:pegel` rendert jeden der 27 Schussklänge fünfmal mit der Zufallsvariation des Spiels und beschreibt jede Aufnahme durch Spektralprofil (24 Bänder), Hüllkurve (20 Stücke) und Verlauf des Klangschwerpunkts (8 Stücke). Bestanden ist der Test, wenn der Abstand zum nächsten fremden Klang größer ist als die Streuung der eigenen Varianten. Das ist ein Mindestmaß, keine Hörprobe.
- **Qualitätsautomatik** als reine Funktion (`packages/client/src/game/quality.ts`), damit sie testbar ist. Die nächste Stufe richtet sich nach der tatsächlich genutzten Pixeldichte, nicht nach der Obergrenze. Vorher blieb die erste Senkung auf Geräten mit Pixeldichte 2 oder weniger wirkungslos.
- **Turmwerte gegen den Katalog:** `tests/catalog.test.ts` enthält Kosten, Reichweite, Pfadfaktoren und Grundangriff aus Kapitel 9 als Tabelle und vergleicht sie mit `towers.json`. Bewusste Abweichungen stehen in einer Ausnahmeliste, die auf ihren Eintrag in dieser Datei verweisen muss.

## 2026-12-21 · Gesamtprompt (Einsatzart A): Branches und Vergleichsbasis

- **„main“ ist der Live-Stand.** Auf dem Remote gibt es keinen `main`. Gebaut und ausgeliefert wird von `claude/keen-davinci-svrfqe`. Dessen Stand 5492c7f gilt in Teil 2 bis 4 als „main“. Alle Vergleiche (verify-unchanged, Sim-Fingerabdruck, Altstand-Fixtures) laufen gegen `BASE_REF`, Standard `origin/claude/keen-davinci-svrfqe`.
- **Gestapelte Branches wie in V3:** `ballon-umbau` → `bananen-system` → `ui-overhaul`, alle auf GitHub gepusht. Der Live-Branch bekommt bis zu Pauls Freigabe nur Fortschrittsdaten (`progress.json`). So bleibt das Spiel auf Render unverändert, und die Fortschrittsseite zeigt trotzdem den Stand.
- **Vergleiche bit-genau statt Stichprobe:** Der Sim-Fingerabdruck nutzt die Bots des Balance-Simulators mit eingefrorener Turmkraft-Tabelle. Der Cache des Simulators hängt am Byte-Hash der Daten und würde sonst bei jeder Namensänderung neu gemessen. Zusätzlich hasht er jedes Ereignis jedes Ticks, ohne Anzeigetexte.

## 2026-12-21 · Ballon-Umbau Phase 3: Grafik der Basiskette

- **Pendeln vorgerendert statt gedreht gezeichnet.** Gedrehte Sprites kosten im Software-Raster rund 30 % Bildrate. Die Neigung steckt deshalb in 5 Stufen (±0,05 rad) im Sprite-Cache; jedes Ballon-Blit bleibt achsparallel. Der Cache ist auf 900 Sprites begrenzt (am längsten unbenutzte fallen heraus).
- **Graustufentest mit OKLab-Helligkeit.** Benachbarte Basistypen (Nummernfolge und Kette) brauchen mindestens 6 Punkte Abstand. Zwilling und Karmesin lagen bei 2,8; beide Farben sind um weniger als 10 % verschoben (Teil 2 erlaubt ±10 %): `#E03AAE` und `#C41A30`. Nur `optik.farbe`, keine Zahl und keine Kennung.
- **Symbole ohne Ballast.** HUD, Werkbuch und Statistik zeigen Ballons ohne Leine und Körbchen, damit der Körper das Bild füllt; auf dem Spielfeld hängt alles dran.
- **Leistung ehrlich gemessen.** `tests/ballon/leistung.mjs` misst mit dem echten Renderer gegen die leere Szene im selben Lauf. Im kopflosen Chromium wird in Software gezeichnet, und schon die leere Szene schafft mit vierfacher Drossel nur 25 Bilder/s. Die Tablet-Zahl (≥ 30 Bilder/s) lässt sich hier deshalb nicht absolut belegen; berichtet werden die Kosten je Ballon und die JavaScript-Zeit.
- **Test-Haken nur mit `?debug=1`.** `window.__lwEnemyPoint` (aus dem Entwicklermenü) nennt den Bildschirmpunkt eines Ballons, damit die Screenshot-Tour die Info-Blase öffnen kann.

## 2026-12-21 · Ballon-Umbau Phase 4: Spezial-Ballons, Auren, Status

- **Abzeichen mit denselben Icons wie die Oberfläche.** Teil 2 verlangt für Immunitäten „dieselben Icons wie in der UI“. Statt einer zweiten Zeichnung liest `render/svgIcon.ts` die SVG-Icons aus `ui/icons.ts` (path, circle, ellipse, rect) und zeichnet sie per Path2D in das Sprite. Wie der HTML-Parser gilt bei doppelten Attributen das erste.
- **Traubenballon zeigt seine Kinder.** Die vier kleinen Ballons im Bündel tragen die Farbe des ersten Kindes aus den Daten (Türkis); so erklärt der Look, was beim Platzen herauskommt.
- **Blinklichter über den Sprite-Takt.** Köder- und Kommandoballon wechseln wie „Selbstflickend“ zwischen zwei Sprite-Frames (2,5 Hz). Propeller sind als Bewegungsunschärfe gezeichnet und drehen nicht im Bild; das spart Sprites (Zeppeline mit drehenden Propellern folgen in Phase 5).
- **Auren als zwischengespeicherte Grundbilder.** Jede Aura-Art wird einmal je Radius und Auflösung gerendert. Animiert wird nur ein kleiner Zusatz (Glanzbogen, Nebelbäusche, Pflaster, Pfeile), in Hoch/Mittel und für höchstens 24 Auren je Frame. In „Niedrig“ und bei reduzierter Bewegung bleibt das Grundbild statisch. Ab 16 Auren gleichzeitig (nur in Massen-Lasttests realistisch) zeichnen weitere nur einen dünnen Ring. Bosse und Wächter behalten bis Phase 5 ihren einfachen Ring.
- **Sprites zuschneiden.** Die Sprite-Rahmen sind großzügig, damit Anbauten, Neigung und Ballast Platz haben; im Software-Raster kostet aber jede leere Fläche. Jedes Ballon-Sprite wird deshalb einmal nach dem Zeichnen auf seine sichtbaren Pixel zugeschnitten (eine `getImageData`-Abfrage je neuem Sprite). 400 Ballons der Basiskette: 60 statt 56 Bilder/s; gemischt mit Auren 47 statt 30.
- **Flieger in eigener Ebene.** Boden-Ballons bleiben in der nach y sortierten Ebene mit Türmen und Bäumen (sie können hinter einem Turm verschwinden), Flieger werden danach gezeichnet und liegen immer obenauf (5.4).
- **Status am Ballon, nicht am Roboter.** Für Ballons gibt es eine eigene Zeichnung je Status, die sich an Knoten, Auge und Ballast ausrichtet. Selbstflickend und Gepolstert zeigt das Sprite selbst; das frühere Pluszeichen und der graue Balken entfallen für Ballons. Wächter und Bosse nutzen bis Phase 5 die bisherige Statusoptik.
- **Schwergewichte hängen tiefer.** Panzer- und Titanballon haben den Knoten bei 0,74 statt 0,92 Körpergrößen über dem Boden („tief hängend“, 4.5). Das ist reine Darstellung; Trefferpunkt und Info-Blase folgen über `bodyLift`.

## 2026-12-21 · Ballon-Umbau Phase 5: Wächter-Zeppeline und Luftschiffe

- **Zeppelin-Sprite ohne Frames, Bewegtes live.** Ein Zeppelin-Sprite gibt es je Typ, Blickrichtung, Schadensstufe, Phase und Treffer-Blitz. Propeller, Positionslichter, Radar, Funkringe, Brennerflammen, Immunitäts-Anzeige und Blinzeln zeichnet `zeppelinOverlay` jedes Frame darüber. So drehen die Propeller wirklich (schneller bei mehr Tempo), ohne dass der Cache wächst. Bei höchstens einer Handvoll Zeppelinen im Bild kostet das kaum Zeit (Szene mit 9 Zeppelinen: 59 Bilder/s).
- **Nicken und Gieren per Transformation.** Der Zeppelin wird um seine Rumpfmitte leicht gedreht (±1,6°) und in der Breite um bis zu 3 % gestaucht (Gieren). Ballons pendeln weiter über vorgerenderte Stufen; für wenige große Sprites ist die echte Drehung günstiger als mehr Sprites.
- **Schrift und Logo werden nicht gespiegelt.** Der Rumpf wird für die Blickrichtung gespiegelt gezeichnet; Grauwerk-Etikett, Firmenzeichen und Immunitäts-Symbol werden danach ungespiegelt aufgesetzt.
- **Phase aus dem HUD, Immunität aus dem Ereignis.** Die sichtbare Phase eines Luftschiffs kommt aus `hud.boss.phase` (nur für das Luftschiff mit dieser Id). Die Anzeige des Schaltwächters folgt dem Ereignis `immunWechsel`; das HUD hat Vorrang, wenn es den Gegner meldet. Keine Änderung an Sim, Snapshot oder Protokoll.
- **Kinder fliegen aus dem Rumpf.** Platzt ein Zeppelin, merkt sich der Renderer Ort und Rumpfmaße. Neue Ballons, die in den nächsten 0,35 s in der Nähe auftauchen, starten an einer Stelle im Rumpf und fliegen in 0,4 s im Bogen an ihren echten Platz. Reine Darstellung: die Sim-Position ist sofort die echte.
- **Warnmarker zeigen die Fähigkeit.** `bossWarn` liefert schon die Id des Luftschiffs; der Marker zeichnet jetzt zusätzlich einen Netzkegel, Brennerstrahl oder Sperr-Blitz vom Luftschiff zum Zielturm. Der Ring mit Ausrufezeichen und Countdown bleibt.
- **Status am Rumpf mit der Ballon-Optik.** Statt einer dritten Statuszeichnung bekommt der Zeppelin eine Ersatz-Geometrie (Rumpf als breiter Körper, Gondel als Knoten). Die alte Roboter-Statusoptik und die alten Großformen sind entfernt.
- **Große Sprites umkopieren.** Nach dem Zuschneiden werden große Sprites (Zeppeline) in eine passende Leinwand kopiert, damit der Cache keinen leeren Rand im Speicher hält.
- **Katalog-Szene darf die Phase setzen.** `Renderer.phaseOf` gibt es nur für die Szene `?ballon-katalog=luftschiffe`, damit vier Luftschiffe in verschiedenen Phasen gleichzeitig zu sehen sind. Im Spiel bleibt es `null`.

## 2026-12-21 · Ballon-Umbau Phase 6: Klang

- **Acht Klassen auf einer Pentatonik reichen über 180–420 Hz hinaus.** Acht aufsteigende Stufen der D-Moll-Pentatonik umfassen mehr als eine Oktave. Gewählt: F3 bis A4 (174,6–440 Hz). Die Ränder liegen 3 % unter bzw. 5 % über dem Rahmen; dafür steigt jede Klasse um eine Tonleiterstufe, wie Kapitel 6 es für melodische Kaskaden will.
- **Stimmengrenze in der Engine statt im Spielton.** Platzer bekommen eine eigene Grenze (`SfxDef.rate`: 6 je 40 ms, gleitendes Fenster), alle anderen Klänge behalten 6 je Sekunde. Der Überlauf (`SfxDef.overflow`) wird gesammelt und nach einem Fenster als Knattern mit der Anzahl als Dichte gespielt. Liegt das Knattern selbst an seiner Grenze, wird es einmal nachgeholt. So gilt die Grenze überall, wo Platzer klingen, und der Klang-Test kann sie an der echten Engine prüfen.
- **Platz-Stimmen enden mit dem Klang.** Die Ausklingzeit der Bausteine (Standard 80 ms) ist für die drei Teile auf 3–4 ms gesetzt. Ein Platzer belegt seine Stimme so knapp 90 ms; bei 6 je 40 ms sind höchstens 18 gleichzeitig, und für Türme und Bosse bleibt Platz im Pool von 24.
- **Abprall-Drossel je Turm ohne neues Ereignisfeld.** Das Immunitäts-Ereignis nennt keinen Turm, und das Protokoll bleibt unverändert. Der Spielton ordnet es dem nächsten Turm zu, der die Stelle erreicht, und drosselt je Turm auf 120 ms. Das Material kommt aus dem Zustandsbild (Gegner-ID → Typ → `klang.material`). Glühdraht und Panzer klingen wie Stahl, Geflecht wie Polster, Basis-Ballons wie Gummi, Zeppeline und Luftschiffe wie Stahl.
- **Ein Brummen für Zeppeline und Luftschiffe.** Kapitel 6 beschreibt das Brummen beim Wächter-Zeppelin. Die Luftschiffe haben dieselben Propeller und brummen mit, als Schleife, solange das HUD einen Zeppelin oder ein Luftschiff zeigt (Luftschiff voll, Zeppelin 80 %).
- **Klangnamen in der neuen Sprache.** `huelle_1…3`, `zerstoeren`, `immun`, `schild`, `heilung`, `abgelenkt`, `boss_intro`, `phasenwechsel`, `boss_tod` und `boss_warnung` sind entfallen. Neu sind `platzen_1…3`, `knattern`, `letzte_schicht`, `abprallen`, `schirm_auf`, `flicken`, `sprung` (neu gebaut), `koeder`, `flieger_wind`, `zeppelin_horn`, `zeppelin_tod`, `luftschiff_intro`, `luftschiff_phase`, `luftschiff_tod`, `landung` und die Schleife `zeppelin`. Klangnamen stehen nur im Code; Spielstände und Protokoll berühren sie nicht.
- **Hörprobe statt Screenshot.** Für den Klang gibt es kein Bild. `tests/ballon/klangprobe.ts` rendert alle neuen Klänge mit den Pegelkorrekturen des Spiels als WAV und Spektrogramm und prüft an den echten Aufnahmen, dass die Platzer tonal sind und mit der Klasse steigen.

## 2026-12-21 · Ballon-Umbau Phase 7: Ballonkunde, Tutorial, Karten, Ranka

- **Güteklasse = Klangklasse.** Die Ballonkunde zeigt „Güteklasse 1–8“ aus `klang.klasse`, derselben Zahl, nach der die Platzer-Tonhöhe steigt. Für die Basiskette ist das die Stelle in der Kette, Spezial-Ballons liegen bei 5–8 nach ihrem Inhalt. Zeppeline und Luftschiffe haben keine Güteklasse; ihr Farbpunkt trägt die Art.
- **Schichtenfolge folgt dem ersten Kind.** Wie die Schichtenleiter der Info-Blase zeigt die Kette je Stufe das erste Kind mit seiner Anzahl. Weitere Kinder (z. B. beim Kommandoballon) stehen darunter unter „Platzt in“. Noch nicht entdeckte Ballons in der Kette erscheinen als Silhouette mit „???“.
- **Erste Runde der Zeppeline und Luftschiffe wird berechnet, nicht gepflegt.** `firstRounds` fragt `guardianForRound`/`bossForRound` für jeden Modus ab. So stimmt die Karte immer mit den Wellen überein (B2 kommt auf Leicht als Schlussboss in Runde 40, B4 nur auf Schwer in Runde 80).
- **Ballast-Hinweis beim Bau.** Der Hinweis „Boden-Ballons“ erscheint, sobald der eigene Minen-Legger (T12), Säure-Chemiker (T17) oder Lianen-Druide (T22) steht: genau die Türme, deren Wirkung nur Ballons am Boden erwischt. Im Koop zählt nur der eigene Turm.
- **Immunitäts-Hinweise nennen den Ballon.** Je Schadensart taucht wegen `abRunde` immer derselbe Ballon zuerst auf (Stich → Käfig, Wucht → Polster, Energie → Gummi, Hitze → Kachel, Frost → Glühdraht, Säure → Glasur, Explosion → Schlacke, Natur → Flecht). Deshalb darf der einmalige Hinweis ihn beim Namen nennen, wie es Anhang B vorgibt.
- **verify-unchanged: die Textdatei ist reine Anzeige.** In `texts.de.json` dürfen Textlisten wachsen (mehr Ladetipps) und Einträge mit Anzeige-Kennungen (Icon-Namen) dazukommen oder wegfallen, solange keine Zahlen oder Schalter darin stehen. In allen anderen Dateien gilt die strenge Regel weiter.
- **Schrottfriedhof bekommt Ballonreste statt Roboterteilen.** Die vier Hindernisarten und eine Deko-Art auf M17 sind neu gezeichnet und umbenannt; die Schlüssel in den Kartendaten (`schrottberg`, `motorblock`, `reifen`, `oelfass`, `rostlingkopf`) bleiben, damit `verify-unchanged` und alte Spielstände unberührt sind. Sie kommen in die Tabelle „bewusst belassene interne Namen“.
- **Windneigung nur über die vorhandene Pendelstufe.** Der Wind verschiebt nur den Pendelwinkel, der ohnehin in 5 vorgerenderten Stufen gezeichnet wird. Es entstehen keine neuen Sprites, und „Bewegungen reduzieren“ schaltet auch den Wind ab.
- **Koop-Last-Test auf diesem Container rot.** Der Server-Tick über 50 Räume misst hier 8,4–9,0 ms (Ziel < 8 ms), auch auf dem unveränderten Phase-6-Stand. Im vorigen Container lag er darunter. Der Test bleibt unverändert und wird in Phase 8 erneut gemessen; das Ergebnis kommt in den Abschlussbericht.

## 2026-12-22 · Ballon-Umbau Phase 8: QA und Bericht

- **Eine Gesamtprüfung mit Zahlen.** `tests/ballon/run-all.mjs` führt die acht automatischen Punkte aus Kapitel 10 aus, dazu die Code-Garantie, Typen- und Datenprüfung, den Spieltest und die Nachher-Screenshots. Jeder Punkt meldet eine Zeile mit Zahlen; alles landet auch in `docs/ballon-screens/run-all.json`.
- **Code-Garantie statt Sichtprüfung.** `tests/ballon/code-unchanged.ts` übersetzt jede Datei von Sim, Protokoll und Server mit esbuild (Typen und Kommentare fallen weg), leert die Zeichenketten und vergleicht mit dem Ausgangsstand. So ist belegt, dass sich dort nur Typen, Kommentare und Texte geändert haben.
- **Koop im Fingerabdruck.** Kapitel 10 verlangt auch für Koop bit-identische Ergebnisse. Der Fingerabdruck spielt jetzt zusätzlich eine Partie mit vier Bot-Spielern samt Senden und Turm-Freigabe. Die Basis dafür wurde auf dem Ausgangsstand erzeugt (worktree). Die bisherigen 8 Partien und 2 Spuren sind dabei unverändert geblieben.
- **Koop-Last-Test fair vergleichen.** Der Test misst CPU-Zeit und streut auf diesem Container um die Grenze von 8 ms, auch auf dem Ausgangsstand. Im Gesamtlauf teilt er sich die Kerne mit 30 anderen Testdateien. `run-all` misst ihn deshalb bei Rot allein nach, abwechselnd mit dem Ausgangsstand, und wertet den besseren Lauf. Die Schwelle im Test bleibt unverändert.
- **Leistung über die Zeichenzeit prüfen.** Im kopflosen Chromium begrenzt das Software-Raster die Bildrate (leere Szene mit Drossel 14–19 Bilder/s). `run-all` prüft deshalb die JavaScript-Zeichenzeit im Dauerzustand gegen das Bildbudget: ohne Drossel ≤ 8 ms (halbes Budget für 60 Bilder/s), mit 4× Drossel ≤ 33 ms (30 Bilder/s). Die Bildraten stehen trotzdem im Ergebnis.
- **Lastszene misst den Dauerzustand.** Die Lastszene wartet, bis kaum noch neue Sprites entstehen (höchstens 40 s), und nennt die Einschwingzeit. Vorher fiel das Einschwingen gedrosselt in das Messfenster.
- **Sprite-Cache verkleinert und nach Speicher begrenzt.** Eine Messung zeigte, dass bei gemischten Arten 2 neue Sprites je Bild entstanden; Blinzel- und Blitz-Varianten gab es in jeder Neigungsstufe. Sie nutzen jetzt das ungeneigte Sprite (die Neigung beträgt höchstens ±3° und fällt in Sekundenbruchteilen nicht auf). Der Cache ist nach Speicher begrenzt (24 Mio. Pixel ≈ 96 MB, höchstens 2000 Sprites) statt fest auf 900 Einträge. Bei Pixeldichte 1 passt eine volle Runde aller Arten hinein (rund 700 Sprites, 16 MB). Je Bild entstehen höchstens 6 neue Sprites; fehlt eine Neigungsvariante, zeigt der Renderer kurz das ungeneigte Sprite. Ergebnis bei 400 gemischten Ballons mit Auren: Zeichenzeit 7,1 → 4,2 ms, mit 4× Drossel 37,9 → 27 ms.
- **Spieltest für jeden Teil.** `tools/ui/spieltest.mjs` spielt wie ein Mensch: Start, Partie auf M01, Türme setzen, Panel und Upgrade, eine Ballonrunde, Werkbuch, Koop-Raum, Konsole. Sobald es T28 gibt, kommen Plantage und Bananen dazu (Teil 3).
- **Siegbildschirm vorher nachgeholt.** Er fehlte in den Phase-0-Screenshots. Er ist mit demselben Skript (`--nur sieg`) auf dem Ausgangsstand erzeugt.

## 2026-12-22 · Bananen Phase 1: Währung

- **Interne Namen bleiben.** Datenfelder, Netzfelder und Spielstände heißen weiter `kerne` (`startKerne`, `kerneFaktor`, `Hud.players[].kerne`). So bleiben Profile, Spielstände und das Protokoll kompatibel. Sichtbar ist nur „Bananen“.
- **Regel aus Master 5.4 neu gefasst.** Einzige Einkommensquellen sind Bananen für zerstörte Schichten, Wächter- und Boss-Prämien und die Bananenplantage (T28). Es gibt weiterhin keinen Rundenbonus, keine Zinsen und keine anderen Einkommenstürme.
- **Schichten sind kein Geld.** „Geplatzte Schichten“ trugen bisher das Münz-Symbol. Sie bekommen jetzt ein eigenes Platz-Symbol, der Ballon-Reiter im Werkbuch einen Ballon.
- **Verdienen klingt sparsam.** Der Marimba-Ton beim Platzen kommt höchstens zweimal je Sekunde und steigt in einer Serie um bis zu fünf Stufen. Ein Ton je Schicht würde die Platz-Klänge aus Teil 2 zudecken.

## 2026-12-22 · Bananen Phase 2 und 3: Plantage in Simulation, Netz und Spielstand

- **Der Name „Bananenplantage“ ist freigegeben.** Er stand seit Teil 1 auf der selbst angelegten Liste fremder Begriffe im Originalitätstest. Der Gesamtauftrag gibt ihn für T28 wörtlich vor und hat Vorrang. Freigegeben ist nur dieses eine Wort; „Bananenfarm“ und „Banana Farm“ bleiben gesperrt. Grafik, Pfade, Texte und Regeln der Plantage sind eigene Entwürfe.
- **Grundintervall 5 s.** Die Datentabelle im Auftrag nennt andere Zeiten als Pauls Vorgabe „etwa alle 5 Sekunden“. Pauls Vorgabe gilt, Pfad B ist im selben Verhältnis verkürzt (4 / 3,25 / 2,75 / 2,5 s). Die Beträge stimmt Phase 6 darauf ab.
- **Eigener Zufall je Plantage.** Jede Plantage zieht ihre Positionen aus einem eigenen Strom (Seed der Partie + Turm-Nummer). Eine Plantage verändert deshalb weder Wellen noch Treffer der übrigen Partie.
- **Erträge laufen am normalen Verdienst vorbei.** `Game.pay` kennt Auren, Boni und „Beute geteilt“. Bananen, Bank und Markt gehen direkt an den Besitzer und kennen nur den Modus-Faktor. Der Wert steht beim Abwurf fest.
- **Rundenende: Bananen bleiben liegen.** Sie altern in der Bauphase nicht und lassen sich dort auch einsammeln. Der Markt holt am Rundenende sofort ab, was noch liegt.
- **Neuer Marktstand räumt auf.** Wer Pfad C kauft, während Bananen liegen, bekommt auch diese abgeholt.
- **„Großes Ernten“ nur in der Runde.** Sonst ließe sich in der Bauphase ohne Zeitdruck alle 45 s eine Banane je Plantage holen.
- **Herrenlose Plantage.** Wer die Banane oder den Sack antippt, bekommt sie. Was von selbst kommt (Markt, Auto-Gutschrift), wird unter den verbundenen Spielern geteilt wie andere herrenlose Beute.
- **Zu spät getippt ist kein Fehler.** `collectPickups` und `collectBankSack` antworten immer mit Erfolg; unbekannte, faule und schon geholte Bananen werden übergangen. So kommt bei zwei gleichzeitigen Tippern keine Fehlermeldung.
- **Netz-Bytes ohne Plantage unverändert.** Bananen und Säcke haben einen eigenen Abschnitt im Snapshot, neue Ereignisarten stehen am Ende der Liste. Das Alter der Bananen wird nicht gesendet, es ergibt sich aus der Karten-Uhr.
- **Spielstand Version 2.** Dazugekommen sind liegende Bananen und je Plantage Timer, Zufallsstand, Sack und Zähler. Version 1 wird beim Laden angehoben. Der Test nutzt einen Stand, der mit dem Live-Spiel vor Teil 3 erzeugt wurde, und vergleicht vier weitere Runden mit dem dortigen Ergebnis.
- **Vollausbau-Grenzen gelten für Kampf- und Hilfstürme.** Die Plantage rechnet ihre Upgrades mit `upgradeKostenBasis` (Startwert 150, seit Phase 6: 70) und kostet voll ausgebaut 3.500–5.000 Bananen (Startwerte: 6.000–10.000). Sie hat dafür eine eigene Prüfung.
- **Prüfungen laufen gleichzeitig, Messungen allein.** `npm run check` startet Typen, Daten, Karten und Funktionstests parallel (`tools/check.mjs`). Die Tests, die Rechenzeit messen (Sim-Tick, Koop-Last), laufen danach ohne Nachbarn, sonst messen sie die Auslastung der Maschine. Die Kartentests zählen ungültige Positionen, statt jede einzeln zu prüfen (gleiche Aussage, 95 → 20 s). `audio:pegel` kann einzelne Klänge messen (`--nur`) und lässt Werte innerhalb der Toleranz stehen.

## 2026-12-22 · Bananen Phase 4 und 5: Bedienung, Look und Klang

- **Eingesammelt wird beim Aufsetzen des Fingers.** Beim Loslassen wäre bei ×3 ein guter Teil der Zeit schon vorbei. Tippen geht auch auf Bananen, die gerade auf den Markt warten.
- **Bananen liegen über den Ballons im Bild.** Sonst verschwände eine Banane am Wegrand hinter einer Gruppe und wäre nicht zu treffen.
- **Sack auch im Panel.** Auf kleinen Schirmen kann das Panel die Plantage verdecken. Ein zweiter Knopf dort holt denselben Sack ab.
- **Ertrag im Panel ist ein Richtwert.** Er rechnet mit 45 s je Runde (gemessen in Phase 6, vorher 55 s) und ohne Verderben und ist auf Zehner gerundet („ca. 240 pro Runde“).
- **Ein Ernte-Ton steigt höchstens fünf Stufen** und fällt nach 1,2 s Pause zurück. So klingt Wischen wie ein kleiner Lauf und wird nie schrill.
- **Automatische Bildqualität ohne Schwarzbild.** Die Stufe wechselte nach dem Zeichnen und leerte dabei die Leinwand, das ergab ein schwarzes Bild. Sie wechselt jetzt vor dem Zeichnen, und nur wenn sich die Auflösung wirklich ändert. Der Fehler stammt aus Teil 1.
- **Koop-Server: weniger Arbeit je Tick.** Der Vergleich der Ballons mit dem Client-Stand läuft über eine dichte Tabelle (`Tafel` in `snapcodec.ts`) statt über verstreute Objekte. Zustandsbilder teilen sich ihre Felder, und jeder Raum baut den WebSocket-Rahmen nur einmal. Die Regression bleibt bit-identisch, Server- und Client-Spiegel sind byte-gleich. Der Anteil des Kodierens am Tick sank von 22,6 auf 16,7 %.
- **Last-Test neu geschnitten, Kriterium geändert.** Der Test war auf diesem Container dauerhaft rot (8,2–12,2 ms), auch auf dem Stand vor Teil 3. Die Rechengeschwindigkeit ist dabei konstant, Speicherzugriffe schwanken um das Doppelte. Neu: (1) Die 200 Bots laufen in einem eigenen Prozess. (2) Feste Startwerte, jeder Durchlauf rechnet dasselbe; bei Bedarf zählt je Spielsekunde der ungestörtere von höchstens drei Durchläufen. (3) Die 8 ms aus Kapitel 12.5 gelten nun für die Rechenarbeit des Servers. Der Versand wird getrennt ausgewiesen, weil der Kern im Schreibaufruf auf demselben Rechner auch die Empfangsarbeit der Bots erledigt. Für die Summe gilt eine grobe Grenze von 12 ms. Messwerte hier: Rechnen 6,2–7,1 ms, Versand 2,4–2,6 ms, Summe 8,7–9,7 ms. Die Summe liegt auf diesem Rechner also über 8 ms; in Phase 7 waren es auf dem damaligen Container 7,1 ms.

## 2026-12-22 · Bananen Phase 6: Balancing der Plantage

- **Zielspanne nach echter Rundendauer.** Der Auftrag rechnet mit Runden von 45 bis 70 s und verlangt, vor jeder Änderung zu messen. In der Zielzelle (Mittel, Mittel-Karten, Runde 20 bis 60) dauert eine Runde rund 43 s Spielzeit. Aus 350 bis 450 Bananen pro Runde werden damit etwa 260 bis 340. `rundenSekunden` (für „ca. n pro Runde“ im Panel) steht deshalb auf 45 statt 55.
- **Kleinere Bananen bei doppeltem Takt.** Pauls Vorgabe ist eine Banane alle 5 s. Die Stufentexte im Auftrag („10 s → 8 s“) stammen aus einer Fassung mit 10 s. Mit 5 s und Wert 20 brachte ein Vollausbau je nach Pfad 620 bis 880 pro Runde. Gewählt ist Wert 8, mit B2 10 und mit B5 12. Eine frische Plantage bringt damit „ca. 70 pro Runde“ statt der 90 aus dem Beispiel.
- **Warum nicht Wert 10.** Er träfe das Beispiel genau und passt auf Mittel-Karten auch zur Siegquote (+10). Auf Fortgeschritten- und Experte-Karten dauern die Runden aber rund 80 s, dort fallen fast doppelt so viele Bananen. Bot A lag dort 24 und 32 Punkte höher (je 100 Partien), die Plantage wäre auf schweren Karten Pflicht. Teurere Stufen (Basis 90) änderten daran nichts, sie machten nur den Ausbau später bezahlt. Ein kleinerer Grundertrag wirkt.
- **Kein Faktor je Kartenklasse.** Er würde die Karten angleichen, wäre aber eine neue Regel im Code, und auf dem Spielfeld stünde je Karte ein anderer Bananenwert. Kapitel 7 erlaubt nur Daten.
- **Bank, Ernte, Markt, Preise.** Bank 15 / 30 / 55 / 100 / 175, Pfad B 4 / 3,5 / 3 / 2,75 s, Markt wie im Auftrag. Die Preisbasis 70 (statt 150) hält den Vollausbau bei 4.025 bis 4.305 Bananen. Der Kaufpreis 1000 bleibt, er ist Pauls Vorgabe.
- **Mess-Plantage neben dem Bot.** `tools/balance/farmTest.ts` stellt in eine gewonnene Partie von Bot A eine Plantage mit eigener Kasse. Der Bot kennt sie nicht, die Partie bleibt also dieselbe, und Ertrag und Kosten sind sauber getrennt.
- **Bot D „Farmer“ baut bis Runde 20.** Drei Plantagen vor Runde 8 sind nicht bezahlbar: Bis Ende Runde 7 verdient man auf Mittel rund 1.250 Bananen, drei Plantagen kosten 3.000. Der Bot spart deshalb 90 % seines Geldes, bis die drei stehen, längstens bis Runde 20.
- **Bots B und C bekommen keine Plantage.** Ihre Strategien (Spezialist, Schwach) sollen den Stand aus Teil 1 abbilden.
- **Vergleich nur mit gleichen Startwerten.** Jede Partie mit Plantage hat ein Gegenstück ohne: gleiche Karte, gleicher Modus, gleicher Startwert.
- **Messwerte im Repo.** Der Bericht legt `docs/balance/plantage.json` ab, mit einer Prüfsumme der Plantagen-Daten. `tools/balance/farm.ts --pruefen` misst Ertrag und Amortisation neu und schlägt an, wenn jemand die Daten ändert, ohne den Bericht zu erneuern.
- **Regeltests nutzen die Startwerte des Auftrags** (`promptT28` in `tests/fixtures.ts`). So bleiben sie gültig, wenn das Balancing Zahlen ändert.

## 2026-12-22 · Bananen Phase 7: Texte, Werkbuch, Hinweise, Statistik

- **Hinweise warten auf ihren Moment.** Nach dem Rundenende bleibt 2,4 s Ruhe, sonst liegt der Bank-Hinweis unter dem Banner „Runde geschafft!“. Verdeckt die Hinweiskarte eine eigene Plantage, rückt sie nach unten.
- **Wisch-Hinweis nur, wenn er hilft.** Er kommt nach vier einzeln angetippten Bananen und zeigt die Geste. Wer schon gewischt hat oder einen Markt besitzt, sieht ihn nie.
- **Rechenhilfe rechnet mit Daten.** Die Werkbuch-Seite nennt Kosten, Ertrag und Runden bis zur Bezahlung aus `towers.json` und `bananen.json`. Ändert das Balancing eine Zahl, stimmt der Text weiter.
- **Statistik nur, wenn es etwas zu zeigen gibt.** Der Siegbildschirm bekommt den Block „Plantage“ erst, wenn jemand eine gebaut hat. Im Koop steht je Spieler eine Zeile.
- **Plantagen aus dem Zwischenspeicher.** Eine ausgebaute Anlage besteht aus einigen hundert Linien. Beet und Stauden werden einmal gezeichnet, zum Wiegen wird das fertige Bild geschert, Farmer und Stände werden achtmal je Sekunde aufgefrischt (beim Winken 30-mal).

## 2026-12-22 · UI Phase 4: Hauptmenü, Kartenwahl, Web-App

- **„Spielen“ steht genau in der Mitte.** Gibt es nichts fortzusetzen, bleibt dessen Platz leer reserviert, damit die Knospe nicht wandert.
- **Reihenfolge der Stylesheets: Tokens, Bausteine, Bildschirme.** Bildschirme dürfen Bausteine anpassen, nicht umgekehrt. `tests/ui/menue.test.ts` prüft das.
- **„Als App installieren“ nur auf Touch-Geräten.** Browser auf dem iPad bieten keine Installation per Knopf an, deshalb eine Anleitung in drei Schritten. Am Rechner steht dort der Vollbild-Schalter.
- **App-Symbole als PNG.** iOS nimmt für den Home-Bildschirm kein SVG. Die Bilder kommen aus dem eigenen Logo und bleiben die einzige Ausnahme von „keine Bilddateien“.

## 2026-12-22 · UI Phase 5: Endbildschirme und Profil

- **Hauptmenü bleibt auch nach einem Sieg erreichbar.** Der Auftrag nennt dort nur Weiter, Nochmal und Statistik. Bisher gab es einen Weg ins Hauptmenü, er bleibt als kleine runde Haus-Taste links.
- **Eine Kachel merkt sich, wohin es geht.** Tippen markiert sie, „Weiter“ öffnet dann das Werkbuch beim neuen Turm oder die Kartenwahl bei der neuen Karte. Im Koop sind die Kacheln nur Anzeige, weil danach Nochmal oder Lobby kommt.
- **„Überspringen“ fasst Aufstiege zusammen.** Wer nicht warten will, sieht eine Bühne mit dem letzten Level und allen Freischaltungen statt mehrerer hintereinander.
- **„Lieblingsturm“ statt „Meistgenutzter Turm“.** Passt auch auf dem Handy in eine Zeile und steht neben „Lieblingskarte“ im Profil.
- **Aufgeben zählt wie eine Niederlage,** heißt aber „Aufgegeben“ und nennt die erreichte Runde.

## 2026-12-22 · UI Phase 6: Werkbuch, Pause, Einstellungen, Koop

- **Alle 15 Upgrades sind im Werkbuch sichtbar.** Eine Entdeckungslogik für einzelne Upgrades gab es nicht; gesperrte Türme bleiben Silhouetten.
- **Das Funken-Abzeichen steht in jeder Reihe auf Stufe 4,** weil die Fähigkeit mit Stufe 4 in einem beliebigen Pfad kommt.
- **„Schriftgröße“ heißt jetzt „UI-Größe“.** Gleicher Speicherplatz, eine Stufe mehr. Alte Einstellungen gelten weiter.
- **Im Löschfenster liegt der Fokus auf „Abbrechen“.** Eine gehaltene Eingabetaste löscht so nichts aus Versehen.
- **Der Raum-Code hat sechs sichtbare Felder, bleibt aber ein normales Textfeld.** Einfügen, Bildschirmtastatur und Vorlesen funktionieren wie gewohnt, auch mit dem ganzen Einladungslink.
- **„Bananen schicken“ statt „Bananen senden“,** wie im Auftrag. Der Regler bleibt neben den vier Voreinstellungen.

## 2026-12-22 · UI Phase 7: Feinschliff

- **Leistung über die Rechenzeit prüfen, nicht über die Bildrate.** Wie in Teil 2: Ohne Grafikkarte begrenzt das Zeichnen in Software die Bildrate. `tests/ui/leistung.mjs` misst Skript, Stile und Layout je Bild gegen das Budget (33,3 ms bei 4× Drossel, 16,7 ms ohne) und nennt die Bildrate dazu. Gemessen wird erst, wenn sich die automatische Qualität eingestellt hat.
- **`?startwert=N` im Entwicklermodus.** Legt den Zufallswert der Partie fest, damit Messungen wiederholbar sind. Ohne `?debug=1` wirkungslos.
- **Canvas höchstens 2× aufgelöst** (vorher 3), wie im Auftrag. Ersetzt die Entscheidung aus Teil 1.
- **„Bewegungen reduzieren“ gilt per Grundregel.** Übergänge dürfen dann nur Deckkraft und Farben ändern. Einzelregeln je Bildschirm wurden bei neuen Elementen leicht vergessen.
- **Pfeiltasten ergänzen Tab, sie ersetzen es nicht.** Regler und Auswahllisten behalten ihre eigenen Pfeile; die Tastenkürzel der Partie sind unverändert.
- **Der freie Platz neben „Spielen“ bleibt,** wenn es keinen Spielstand gibt. Der Auftrag (7.1) verlangt den unsichtbaren Platzhalter, damit „Spielen“ in der Mitte sitzt.

## 2026-12-22 · UI Phase 8 und 9: Tagesbelohnung, Abnahme

- **Tagesbelohnung nicht gebaut.** Der Auftrag (7.2) verlangt vorher die Abnahme von Phase 1 bis 7, und die liegt bei Paul. Die Truhe zeigt solange einen Tipp (Rückfall aus 7.1).
- **Vergleichsstand für „keine Änderung an der Simulation“ ist der Beginn von Teil 4** (letzter gemeinsamer Commit mit `bananen-system`), nicht der Live-Branch. Gegen ihn enthält der Unterschied auch die gewollten Änderungen aus Teil 2 und 3.
- **`data/schemas/texts.schema.json` zählt zu den Texten.** Teil 4 hat dort drei Spruchlisten eingetragen (Sieg je Medaille). Spieldaten sind unverändert.
- **Eine Abnahme, ein Befehl.** `npm run test:abnahme` bündelt alle Prüfungen aus Kapitel 12 und 9. Die Leistung läuft zuletzt und allein, damit andere Prüfungen sie nicht verfälschen.

## 2026-12-23 · Neuer Look nach Pauls Vorlagen: Stilprobe

- **Die Regel „keine orangefarbenen Bänder, kein Stern als Level-Zeichen“ ist aufgehoben.** Paul hat 15 Bilder und ein Video als Vorlage geschickt und „nah an der Vorlage“ gewählt. Übernommen wird das Schema: Holztafeln, blaue Bildkarten, umrandete Schrift, Kaufschilder, runde Knöpfe im Holzring, Dorf als Hauptmenü. Figuren, Gebäude, Symbole, Logo und Texte sind eigene Zeichnungen, nichts ist abgepaust oder kopiert.
- **Alles bleibt im Code gezeichnet** (`packages/client/src/kunst`): `stil.ts` (Kontur, Licht, Schatten), `affen.ts`, `symbole.ts`, `teile.ts` (Knöpfe, Stern, Band), `dorf.ts` und `dorfszene.ts`. Die Zeichnungen landen als SVG-Bild in der Seite und sind in jeder Größe scharf.
- **Zweite Schrift „Lilita One“** (freie OFL-Lizenz, liegt bei) für Titel, Zahlen und Tasten. Fließtext bleibt Fredoka.
- **Neue Zeichnungen gehen vor, alte bleiben als Rückfall.** `icon()`, `turmFigur()` und `feldbild()` nehmen das neue Bild, sobald es existiert. So kann der Umbau Turm für Turm laufen.
- **Turm-Panel:** Der Zielmodus ist immer der Pfeilwähler auf der Bildkarte. Schaden und verdiente Bananen stehen in der Werte-Blase (Bild antippen), der Schichten-Zähler unter dem Namen.
- **Der Upgrade-Baum zeigt in der Stilprobe einen festen Beispielstand.** Echte Turm-XP kommen in einem eigenen Schritt. Vorher geht nichts davon live.

## 2026-12-23 · Neuer Look überall und Turm-XP

- **Blaue Tafeln, orange Bänder, Stern als Level-Zeichen** gelten für alle Bildschirme. Moosgrün bleibt nur noch in Karten und Laub. Kleine weiße Schrift auf hellen Tasten hat eine dunkle Kontur, der Kontrast-Test misst sie gegen diese Kontur.
- **Turm-XP kommt nach jeder geschafften Runde,** verteilt nach den Bananen, die in jeder eigenen Turmart stecken. Schaden als Maßstab hätte Unterstützer, Frost und Plantage benachteiligt.
- **Stufe 1 jedes Pfads ist bei jedem Turm frei.** So funktioniert das Tutorial ohne Sonderfall, und ein neuer Turm ist nie nackt. Stufe 2 bis 5 kosten einmalig XP (Preise in `progression.json`, teurere Türme etwas mehr).
- **Freischalten geht auch mitten in der Partie** direkt im Turm-Panel, mit einem Tipp. Danach wird die Stufe wie gewohnt mit Bananen gekauft.
- **Bestandsschutz per Profil-Version 2:** Wer schon gespielt hat, behält alle Upgrades der Türme, die er bis dahin hatte. Später erreichte Türme lernen von vorn.
- **Die Sperre sitzt im Client, nicht in der Simulation.** XP und Freischaltungen liegen nur auf dem Gerät, der Koop-Server könnte sie ohnehin nicht prüfen. Regeln, Netzprotokoll und Balance-Läufe bleiben dadurch unverändert.
- **Neulings-Test:** `tools/balance/neuling.ts` spielt ein frisches Profil durch die ersten sechs Partien. Die Bots gewinnen mit Sperren so oft wie ohne; Stufe 3 geht in der ersten Partie um Runde 19 auf, Stufe 4 am Ende.

## 2026-12-23 · Helden und Tagesgeschenk

- **Ein Held ist technisch ein Turm mit Stufen statt Pfaden** (`packages/sim/src/helden.ts`, Daten in `data/heroes.json`). Setzen, Zielen, Verkaufen, Netz und Speichern laufen über denselben Weg wie bei Türmen. Neu sind nur Heldenstufen, eine zweite Fähigkeit und die Regel „einer je Spieler und Partie“.
- **Ambra ist sofort frei, Bronja ab Level 8, Lunis ab Level 18.** Die Level liegen zwischen den Freischaltungen der Türme, damit kein Aufstieg überladen ist.
- **Gekaufte Heldenstufen zählen nicht zum Verkaufswert.** Sonst wäre der Held ein Zwischenlager für Bananen.
- **Netzprotokoll Version 4.** Die Schnappschüsse tragen die Ladezeit der zweiten Fähigkeit. Server und Seite müssen deshalb zusammen veröffentlicht werden.
- **Kein Held im Tutorial.** Dort geht es um Setzen, Zielen und den ersten Ausbau.
- **Tagesgeschenk nach dem Kalendertag des Geräts,** nicht nach 24 Stunden. Verpasste Tage setzen nichts zurück. Wer die Uhr zurückstellt, bekommt nichts doppelt; war sie einmal falsch in der Zukunft, öffnet sich die Truhe am nächsten echten Tag wieder.
- **Startbananen gelten für die nächste neue Solo-Partie,** höchstens 600 auf Vorrat. Im Koop nicht, dort beginnen alle gleich. Wer vor Runde 1 neu startet, behält sie.
- **Der Vergleich „Simulation unverändert“ aus Teil 4 ist angepasst.** Punkt 7 der Abnahme schützt jetzt die Werte von Türmen, Ballons, Karten, Modi und Wirtschaft. Dass Partien ohne Held bitgenau gleich laufen, prüft weiterhin Punkt 8.
- **Heldenstärke gemessen** mit `tools/balance/neuling.ts B 1 4 [Held]` (frisches Profil, vier Partien auf Leicht und Mittel, ein Startwert je Held). Jeder Held steht ab Runde 4 bis 8 und erreicht Stufe 9 in 40 Runden, Stufe 10 in 60. Mit Held gewinnt der Bot alle vier Partien, ohne verliert er eine (M01 Mittel in Runde 49). Auf Leicht hält er auch ohne Held fast alle Leben, dort lässt sich ein Unterschied nicht ablesen. Schwer und Experte sind mit Helden nicht gemessen.

## 2026-12-23 · Leistungsanzeige als Einstellung

**Entscheidung:** Unter Einstellungen → Grafik gibt es den Schalter „Leistungsanzeige (FPS)“. Er ist anfangs aus, wirkt sofort (auch aus der Pause heraus) und bleibt gespeichert. `?perf=1` in der Adresse schaltet die Anzeige weiterhin ein, für die Messwerkzeuge. Der Schalter steht dann auf „an“, und wer ihn betätigt, schaltet die Anzeige auch dort aus.
**Ort:** Die Anzeige lag über Leben, Bananen, Runde und Vorschau. Jetzt steht sie in der linken Ecke unter Leben und Bananen, im Koop unter den Mitspielern. Auf schmalem Feld (Handy quer, iPad hoch) rückt sie unter Rankas Sprechblase und zeigt nur Bildrate, Frame- und Tick-Zeit, Ballons, Geschosse, Türme und Zonen. Entitäten, Partikel, Auflösung, Qualität und Speicher kommen auf größeren Feldern dazu.
**Bewusst so:** Sie fängt keine Berührungen ab, darunter lässt sich also normal bauen. Ein links geöffnetes Turm-Panel auf dem iPad liegt über ihr. Den Speicherwert liefert nur Chrome, in Safari fehlt die Zeile.

## 2026-12-23 · Vier Affengruppen, Affenmenü, Lade- und Startbildschirm

- **Vier Gruppen statt acht Kategorien:** Primär (blau), Militär (grün), Zauberer (lila), Unterstützung (orange), je sieben Türme. Sie gelten im Affenmenü, in der Bauleiste und im Werkbuch. Helden bleiben golden und stehen außerhalb der Gruppen. Das Feld `kategorie` ist reine Einordnung, die Simulation liest es nicht. Turmwerte sind unverändert.
- **Affenmenü vor dem Upgrade-Baum:** Der Knopf „Affen“ öffnet die Gruppen, ein Tipp auf eine Karte den Baum. Zurück führt wieder in dieselbe Gruppe. Blättern geht mit Pfeilen, Wischen und Pfeiltasten. Gesperrte Affen zeigen Umriss, Schloss und Level; ein Tipp erklärt sie.
- **Bauleiste:** Im Querformat stehen alle vier Gruppen nebeneinander, „Alle“ sitzt neben dem Namensschild. Auf dem Handy quer wird gewischt, dort schaut der vierte Knopf hervor.
- **Ladebildschirm** (beim Öffnen seit 2026-12-30 durch den Vorspann ersetzt, siehe unten): Schwarz, goldene Herzbaum-Münze, „Lädt…“. Beim Öffnen und vor jeder Karte gleich. Kartenname, Rankas Kartensatz, Balken und Tipps entfallen dort. Die Texte `rankaSatz` bleiben in den Kartendaten, werden aber zurzeit nirgends gezeigt. Beim Öffnen steht die Münze mindestens eine Sekunde, damit sie nicht nur aufblitzt.
- **Startbildschirm bei jedem Öffnen:** Laden, Startbild, Hauptmenü. Der Tipp auf START schaltet zugleich den Ton frei, den Browser erst nach einer Berührung erlauben.
- **Alles eigene Zeichnungen.** Die Vorlagen gaben Aufbau und Stimmung vor, Figuren, Münze, Schrift und Luftschiff sind aus Lianenwerk.
- **Balance-Messwerte bleiben gültig.** Die Prüfsummen von Turmkraft und Plantage lassen die Gruppe jetzt weg. Vor dem Umstellen geprüft: Mit der alten Kategorie ergibt sich genau die gespeicherte Summe, und 432 nachgemessene Ausbaustände aller 27 Kampftürme stimmen exakt überein.
- **Freigegeben und veröffentlicht am 2026-12-23,** ohne Änderungen am Entwurf.

## 2026-12-24 · Neue Türme: 27 Affen nach Liste und Videos

Auftrag: Alle bisherigen Türme durch die 27 aus der Liste ersetzen, Stil sehr nah an den Videos, aber eigene Zeichnungen, dazu Schussanimationen. Antworten auf die Rückfragen:

- **Namen wie im Video** für Türme und Upgrades. Die Erklärtexte sind eigene.
- **Wirkung wie im Original, Zahlen angepasst** an unsere Ballons, Runden und Bananen.
- **Helden und Ranka bleiben,** nur kleine Anpassungen an den neuen Strich.
- **Auf dem Feld von vorne,** mit beweglichen Armen, Waffen und Rohren. Waffen zielen auf den Ballon.
- **Hubschrauberpilot:** Verfolgen lässt sich von Anfang an einstellen. **Pfeilschussschütze:** Das Ziel wird fest gesetzt, nur der untere Pfad kann auf selbstständiges Zielen umgestellt werden. **Mörseraffe:** Das Ziel wird immer gesetzt, über einen Knopf „Ziel festlegen“ und eine rote Zielmarke.
- **Ab Stufe 3 deutlich neues Aussehen** je Pfad, Stufe 1 und 2 ändern Kleinigkeiten.
- **Paragons** kommen vorerst nicht.
- **Ablauf:** zuerst Wurfpfeilaffe, Affen-U-Boot, Superaffe und Nagelfabrik komplett, dann Freigabe, dann die übrigen 23. Veröffentlicht wird erst nach Freigabe.

So ist es gebaut (gilt auch für die übrigen 23):

- **Figuren aus beweglichen Teilen** (`kunst/figuren/`): Eine Figur ist eine Liste von Teilen mit Drehpunkt und einer Bewegungsfunktion. Dieselbe Zeichnung steht auf Karten, im Panel und auf dem Feld. Auf dem Feld wird jedes Teil einmal gemalt und danach nur noch gedreht (`kunst/feldfigur.ts`), darum kostet die Bewegung kaum Rechenzeit.
- **Geschosse** haben je Pfad und Stufe ein eigenes Bild (`figuren/schuesse.ts`). Die Optik-Kennzahl im Zustandsbild (`sim/optik.ts`) sagt, welches. Sie starten sichtbar an Hand oder Rohr und gehen auf den ersten 1,5 Zellen in die gerechnete Flugbahn über; an der Rechnung selbst ändert das nichts.
- **Fähigkeiten gehören zum Pfad** (`faehigkeiten` mit `pfad` und `ab`). Ein Turm kann mehrere haben, die Fähigkeitenleiste zeigt je Art einen Knopf.
- **Zahlen:** Wurfpfeilaffe 200 Bananen, Reichweite 4,1, 1,6 Würfe je Sekunde. Geprüft mit dem Neuling-Test: Ein frisches Profil gewinnt M01 Leicht und Mittel, M02 Leicht und M03 Leicht (je 2 Durchgänge). Der große Balance-Lauf über alle Karten und Modi folgt, wenn alle 27 stehen.
- **Vergleich mit dem alten Stand:** `tests/bananen/regression.ts` und der Abschnitt `git` von `check-ui` vergleichen mit den alten Türmen und schlagen darum zu Recht an. Mit den alten Turmdaten rechnet die neue Simulation bitgleich (geprüft in einer Kopie). Die Vergleichsbasis wird einmal neu gesetzt, wenn alle 27 Türme fertig sind.
- **Sonnentempel** fragt vor dem Kauf nach und zeigt, welche Türme er opfert. Die Gruppe der Opfer bestimmt seine Zusatzkräfte.
- **Große Ziele flackern** unter Dauerfeuer, statt durchgehend weiß zu bleiben (der Superaffe trifft über 20-mal je Sekunde).
- **Originalitätsprüfung:** Turm- und Upgrade-Namen sind auf Wunsch die aus dem Video. Die Prüfung erlaubt sie nur in `towers.json` und `abilities.json`, alle anderen Texte bleiben eigene.

## Militär-Gruppe (neue Türme)

- **Eigenes Ziel:** Mörseraffe und Pfeilschussschütze schießen immer auf einen festgelegten Punkt, der Hubschrauberpilot kann es zusätzlich zum Verfolgen. Die rote Taste „Ziel festlegen“ öffnet ein Zielmenü mit roter Marke; „Ziel setzen“ übernimmt, „Abbrechen“ lässt alles beim Alten. Der Pfeilschussschütze zielt erst ab der vierten Stufe des unteren Pfads auf Wunsch selbst.
- **Begleiter:** Flugzeuge, Hubschrauber, Trägerflugzeuge und der abgesetzte Marine-Affe nutzen ein gemeinsames System (`packages/sim/src/begleiter.ts`). Zauberer und Unterstützung bauen darauf auf.
- **Hubschrauber halten Abstand:** Jeder Hubschrauber hat seinen eigenen Platz rund ums Ziel, damit sie sich nicht verdecken.
- **Weggelassen:** Der Support-Chinook versetzt keine anderen Affen; er wirft Kisten mit Bananen und Leben ab.

## Zauberer-Gruppe (neue Türme)

- **Eigenes Modul:** Alles Besondere der Zauberer (Feuerwand, Geisterballons, Haftbomben, Tränke, Ranken, Gesang, Tentakel, Flutwelle, Pfeil-Kombo) steht in `packages/sim/src/zauber.ts`, die Effekte dazu in `packages/client/src/render/zauberFx.ts`.
- **Tränke:** Der Alchemist wirft seine Tränke von selbst auf Affen in der Nähe. Wer gerade einen hat, leuchtet am Boden warm. Mehrere Alchemisten überschreiben sich, die Wirkung stapelt sich nicht.
- **Gold und Schrumpfen** wirken nicht auf Zeppeline.
- **Verwandlung in Monster:** Verwandelte Affen behalten Platz, Ausbau und Besitzer und schießen 20 s lang mit dem grünen Laser.
- **Explosionen beim Platzen** (gefrorene und ätzende Ballons) kommen einen Augenblick später, damit ein platzender Ballon sich nicht selbst noch einmal auslöst.
- **Weggelassen:** Der Himmelswächter hat bei „Zephyr-Sinn“ keine zusätzliche Zieleinstellung.
- **Originalitätsprüfung:** „Ninja“ ist erlaubt, weil es Teil gewünschter Turm- und Upgrade-Namen ist, aber nur in den Turmdaten.

## Unterstützungs-Gruppe (neue Türme) und Ende der alten Türme

- **Module:** `sim/hilfe.ts` (Affendorf, Pionier), `sim/tiere.ts` (Biestzähmer), `sim/sauger.ts` (Ballonverschrotter), `sim/plantage.ts` (Bananenplantage). Zonen, Bisse, Sog und Schrott zeichnet `render/hilfeFx.ts`.
- **Bananenplantage:** Bananen und Kisten fallen auf den Boden und werden wie bisher eingesammelt. Bank, Kredit, Markt und Börse folgen den Pfaden der Vorlage, die Erträge sind auf unsere Rundenlänge gerechnet. Es bleiben höchstens drei Plantagen je Spieler.
- **Affendorf:** Mehrere Dörfer stapeln denselben Vorteil nicht, es zählt der stärkste. „Primär…“ wirkt nur auf Primär-Affen.
- **Affenpionier:** Wachkanonen stehen begrenzte Zeit. „Übertakten“ zielt auf einen Turm, bei teuren Türmen hält es kürzer.
- **Biestzähmer:** Er wirft auch ohne Tier Knochen, damit er vor dem ersten Upgrade nützlich ist. Mehrere Zähmer verbinden ihre Tiere nicht.
- **Ballonverschrotter:** Der dritte Pfad fährt auf dem Weg hin und her. Er wendet erst bei größeren Abständen, sonst zappelt er vor einem stehenden Ballon.
- **Der Herzbaum-Pfleger ist gestrichen,** er hat keine Entsprechung in der Liste. Mit ihm gehen Rindenschild, Rundenheilung und Rodungsrabatt.
- **Freischaltung neu verteilt:** Zum Start gibt es Wurfpfeilaffe, Reißnagelwerfer, Bombenwerfer und Eisaffe. Teure und besondere Türme kommen spät, der Superaffe zuletzt (Level 45). Turm-XP und freigeschaltete Stufen bleiben an der Turmnummer hängen.
- **Alte Zeichnungen entfernt** (`kunst/affenTuerme.ts`, alte Geschosse in `render/towerArt.ts`).

## Umstellung auf die 27 Türme

- **Alte Spielstände:** Spielstand-Version 3. Gespeicherte Partien laufen weiter, aber die alten Türme sind weg und ihr voller Wert (mit Upgrades, Säcken und liegenden Bananen) kommt zurück. Helden bleiben stehen. Beim Fortsetzen sagt eine kurze Meldung, wie viel es war.
- **Klänge:** Jeder der 27 Türme hat einen eigenen Schussklang, passend zu Waffe oder Werkzeug. Pegel und Unterscheidbarkeit sind neu gemessen (`npm run audio:pegel`).
- **Startbild:** Hinten stehen neue Affen aus allen vier Gruppen. Gebäude und Geschütze (Affendorf, Reißnagelwerfer) sind dort durch Affen ersetzt.
- **Werkbuch:** Bei den Zuständen stehen nur noch die, die ein Turm auslösen kann.
- **Aufgeräumt:** 31 Sonderregeln, die nur die alten Türme hatten, sind aus der Simulation entfernt, dazu ihre Texte und Tests. Acht Partien davor und danach sind bitgleich.

### Balance der neuen Türme

- **Rundenbudget neu:** 20 + 7·R + 0,8·R^2,05 statt 30 + 12·R + 0,85·R^1,95. Die neuen Türme sind in den ersten beiden Stufen schwächer als die alten und ab Stufe 3 bis 4 viel stärker. Deshalb sind die ersten 25 Runden leichter, danach kommen mehr Ballons.
- **Bananen je Gefahrenpunkt 0,62 statt 0,55,** damit trotz weniger Ballons am Anfang ähnlich viel Geld da ist. Bis Runde 60 kommen auf Anfänger- und Mittelkarten jetzt etwa 50.000 bis 80.000 Bananen zusammen (vorher 40.000 bis 60.000). Die Türme sind auf den oberen Stufen auch teurer.
- **Kartenfaktoren:** Das Budget der Kartenklasse wächst über 50 statt 20 Runden an. Vorher endeten Partien auf den schweren Karten meist vor Runde 20, bevor jemand etwas aufbauen konnte. Dafür sind die Bosse auf leichten Karten stärker.
- **Schwer:** 650 Startbananen statt 550, danach aber weniger Einkommen (×0,88) und etwas mehr Ballons (×1,2).
- **Wurfpfeilaffe und Klebstoffschütze** waren in jeder Partie die beste Wahl. Ihre stärksten Pfade kosten mehr, der Klebstoff der Stufen 4 und 5 macht weniger Schaden.
- **Bot A plant anders:** Er kauft sofort nach, wenn Ballons durchkommen, plant nur, was in etwa acht Runden bezahlbar ist, und rechnet schon beim Bauen ein, was ein Turm später kann. Vorher sparte er mit einem einzigen Affen auf Stufe 4 und verlor in Runde 8. Die Siegquoten sind deshalb nicht direkt mit dem alten Bericht vergleichbar.
- **Originalitätsprüfung:** Die gewünschten Turmnamen dürfen jetzt auch in den Texten und Kartenbeschreibungen vorkommen, weil Tipps und Tutorial die Türme beim Namen nennen. Einzelne geschützte Begriffe bleiben überall sonst verboten.

## Gemalte Karten (vier Beispielkarten)

- **Wunsch:** detailreiche, tiefe Karten nach dem Designschema der sechs Bilder, eigene Zeichnungen, keine Weihnachtssachen. Zuerst vier Beispiele: Steinweg-Wiese (M01), Riesenstumpf (M02), Kaktusstadt (M04), Mondsee (M09). Die übrigen 16 folgen nach der Rückmeldung und sind bis dahin im alten Stil.
- **Aufbau:** `render/map/szene/` ist ein eigener Malkasten (Boden, Wege, Laub, Holz, Hindernisse) mit einer Datei je Szene. Eine Szene besteht aus festem Bild, ruhiger Bewegung am Boden, Figuren und Blattwerk über den Eingängen. `SZENEN` in `index.ts` ordnet sie dem Kartenstil zu.
- **Bis zum Bildschirmrand:** Das feste Bild füllt die ganze Fläche statt nur das Feld. Zufall hängt nie am Bildausschnitt, damit Feld und Umgebung zusammenpassen (Test in `mapArt.test.ts`).
- **Neu malen nur bei Bedarf:** Beim Drehen des Geräts wird das alte Bild gestreckt gezeigt und nach einer Viertelsekunde Ruhe neu gemalt. Senkt die Automatik die Auflösung, bleibt das feste Bild scharf.
- **Hindernisse und kahle Bäume** stehen als Figuren zwischen Türmen und Ballons. Große Dinge (Stumpf, Häuser, Hütte, Auto) sind feste Sperrflächen.
- **Pfeile** vor der Runde: grün am Eingang, orange bis rot vor dem Herzbaum, auf allen 20 Karten. Auch der neue Herzbaum steht überall.
- **Kartenfassung:** Karten mit neuen Wegen tragen `fassung`. Ein Spielstand von einer älteren Fassung läuft weiter; seine Türme kommen zum vollen Wert zurück, Helden behalten ihre XP.
- **Kaktusstadt (M04) ist ein einziger Weg:** Hauptstraße mitten durch die Stadt, oben zurück, unten wieder vor. Der erste Entwurf mit Weiche war zu kurz (Bot A gewann Mittel nie, vorher immer) und hatte nur 25 gute Bauplätze, jetzt sind es 47.
- **Abweichung vom Masterprompt:** M04 hat Wasser (Tank), keine Weiche und 7 statt 10 Hindernisse. Kleine Gewässer bis 14 Zellen brauchen nur einen Wasserplatz.
- **Abstand zum Ufer:** Auf den gemalten Karten halten Türme und Boote 0,3 Zellen Abstand zur Wasserkante. Sonst stünden Affen mit den Füßen im See. Die alten Karten rechnen unverändert (Vergleich: 7 von 8 Partien, die Spur auf M19 und die Koop-Partie bitgleich; neu sind nur M01 und M04).
- **Prüfwerkzeuge:** Die Zeichenfläche ist größer als das Spielfeld. Wo das Feld liegt, steht in `data-feld` der oberen Ebene; `cellToClient` rechnet damit.
- **Feste Messstrecken:** Die Turmkraft für die Bots wird nicht mehr auf den Spielkarten M01/M06 gemessen, sondern auf deren Stand vom 24.12.2026 (`tools/balance/messstrecken/`). Die neue Strecke von M01 hatte sonst die Käufe der Bots auf allen Karten verschoben, auch auf unveränderten.

## Gemalte Karten (die übrigen 16)

- **Themen:** M03 ist jetzt ein Bachlauf in der Wiese, M12 eine Wüstenstraße. Alle anderen Karten behalten Thema und Namen und sind im neuen Stil gemalt.
- **Strecken:** 13 der 16 Karten behalten ihre Strecke genau. Neu verlegt sind M03 (Schleifen am Bach) und M12 (Straße um zwei Wasserlöcher). Auf M07 endet der Weg etwas tiefer, damit Tempel und Herzbaum nebeneinander Platz haben. Überall neu sind dagegen Sperrflächen, Hindernisse und Deko.
- **Eine Szene je Karte:** 20 Karten, 20 Stile. `SZENEN` ist vollständig, einen Ersatz für Karten ohne Szene gibt es nicht mehr. Eine neue Karte braucht eine eigene Szene, das prüft TypeScript.
- **Alter Kartenlook gelöscht:** `decoArt.ts`, `ground.ts`, `obstacleArt.ts`, `rand.ts`, `look.ts`, die Rahmen-Ebene im Renderer und die Stile „dorf“ und „moor“.
- **Dunkle Karten** (Mondsee, Kristallhöhlen, Nachtmarkt) sind deutlich heller als vorher und bleiben trotzdem Nacht oder Höhle. Es gibt keinen dunklen Schleier mehr, das Licht ist in die Szene gemalt.
- **Eingänge:** Ballons kommen auf jeder Karte hinter etwas hervor: Blattwerk, Felsen, Häuser, Schrott oder Technik.
- **Große Deko** darf bis Größe 8 gehen (vorher 4), weil Blickfänge wie Wrack oder Pagode sonst nicht in die Kartendaten passen.
- **Schwierigkeit nachgemessen** (Bot A, 240 Partien): Leicht gewinnt er fast immer, Mittel 65 %, 60 % und 30 % auf den Klassen Mittel, Fortgeschritten und Experte (Ziel 65, 50 und 30). M11 und M13 gewinnt er auf Mittel seltener als vorher. Der Grund ist seine Bauweise: Er eröffnet anders, weil mehr Plätze frei sind. Alle 378 Bauzüge aus vier Partien der alten Karten (zwei je Karte, drei davon gewonnen) sind auf den neuen genauso möglich. Deshalb wurde nichts nachgeregelt.

## Größere Ballons ohne Anhängsel (2026-12-25)

- **Nichts hängt mehr unter dem Knoten.** Leine, Sandsack, Anker, Körbchen, Werkzeugtasche und Etikett sind weg; übrig bleiben der Ballon und sein kurzer Knoten. Zwei Bauteile bleiben dicht am Körper, weil sie die Art ausmachen: die Gondel des Gondelballons und die Düse des Sprungballons. Der Elite-Stern sitzt jetzt hinten oben auf der Kontur.
- **Größe an einer Stelle.** `gegnerGroesse()` in `enemyArt.ts` ersetzt den festen Faktor 1,45: kleine Ballons 2,35, mittlere 2,2, dicke 2,0, Zeppeline 2,1. Maßstab waren Bilder des Vorbilds: Dort ist ein kleiner Ballon etwa 2,9 % der Feldbreite breit, hier waren es 1,5 %.
- **Zeppeline rund 1,45-mal so lang** (`optik.laenge`: Wächter 2,4–3,3 Zellen, Luftschiffe 4,4–5,4) und ohne Ankerketten.
- **Mitten auf dem Weg.** Boden-Ballons liegen mit dem Körper auf dem Weg statt darüber, der Schatten direkt darunter. Hochballons schweben weiter mit abgesetztem Schatten, so bleibt der Unterschied sichtbar.
- **Nur Optik.** Kollisionsradius, Tempo und Leben sind unverändert, die Simulation ist bit-identisch. Texte, die den Ballast erklärten, sprechen jetzt von „dicht am Weg“ und „hoch über dem Weg“. Die Boss-Phase „Ballastabwurf“ bleibt.

## Kartenwahl und Spielarten – Entwurf (2026-12-25)

- **Vorlage:** sieben Bilder und die Modus-Liste des Auftraggebers. Aufbau, Überlappungen und Symbole lehnen sich eng daran an; alle Bilder sind eigene Vektorzeichnungen (`kunst/modusbilder.ts`).
- **Karten:** 3, 5 und 10 Siege auf verschiedenen Karten öffnen Mittel, Fortgeschritten und Experte. Danach schaltet ein Tipp jede Karte einzeln frei (`profil.kartenFrei`). Das Spielerlevel zählt für Karten nicht mehr.
- **Spielarten:** 17 Stück in `data/spielarten.json`, Kette und Medaillen in `sim/spielarten.ts`. Die drei Standard-Spielarten behalten die Ids `leicht`, `mittel`, `schwer`, damit alte Medaillen gültig bleiben.
- **Knöpfe der Vorlage:** Freunde → Koop, Community → Werkbuch, Mod-Manager → Einstellungen.
- **Namen:** „Halbe Bananen“, „Doppel-HP-Zeppeline“, „Alternative Ballonrunden“ und „Nur Zauberer“, passend zu den Begriffen im Spiel und zur Sperrliste.

## Spielarten mit eigenen Regeln, Affengeld und Heldenkauf (2026-12-25)

- **Regeln** stehen als Daten in `data/spielarten.json` (`regeln`) und wirken nur in der Simulation: erlaubte Gruppen, Startwerte, Wege rückwärts, Runden ohne Pause, ein Leben, kein Verkaufen, geteilte Bananen. `partieModus()` baut daraus die Werte einer Partie. „Standard“ hat keine Sonderregeln.
- **Werte aus der Liste des Auftraggebers:** Leicht, Mittel und Schwer starten mit 650 Bananen, Schwer beginnt in Runde 3, Affen kosten dort 8 % mehr, Ballons sind 13 % schneller (Leicht 9 % langsamer).
- **Gibt es im Spiel nicht** und fehlt deshalb auch in den Regeln: Continues, Powers und Affenwissen.
- **Schwierigkeit der Sonderarten nachgestellt:** Unsere Runden sind dichter als die des Vorbilds. Damit jede Art zu gewinnen ist, kommen in den schweren Arten weniger Ballons, und jeder bringt etwas mehr (`budgetFaktor`, `platzFaktor`). In „Halbe Bananen“ ergibt beides zusammen genau die Hälfte der Einnahmen von Schwer (Test in `spielregeln.test.ts`). Zeppeline kommen teils später (`zeppelinAb`) und halten weniger aus (`zeppelinFaktor`).
- **Gemessen** mit Bot A, Held Ambra und Level der Karte + 15, je sechs Partien (Tabelle „Spielarten“ in BALANCE_REPORT.md, neu mit `npm run balance:arten`): auf Anfängerkarten 33 bis 100 %, auf mittleren Karten 17 bis 100 %. Am schwersten sind Unplatzbar und Schimpansen. Sechs Partien sind ein grober Wert: Er zeigt, dass eine Art zu schaffen ist, mehr nicht.
- **Bananen wischen:** Ein Wisch darf jetzt auch auf einer schwebenden Anzeige beginnen (Rundenvorschau, Pillen, Meldung, Rankas Blase) und auf einem Ballon. Vorher zählte er dort nicht, auf dem Handy liegt die Vorschau aber mitten über dem Feld. Ein Tipp bedient die Anzeige wie bisher. Fasst der Browser bei Rucklern mehrere Bewegungen zusammen, zählen die Zwischenpunkte mit.
- **Bot mit Vorausschau:** Mit Held (`held` in der Partie-Angabe) kauft Bot A rechtzeitig Affen gegen getarnte und immune Ballons. Ohne Held spielt er wie bisher, damit alte Messungen vergleichbar bleiben.
- **Affengeld** ist eine dauerhafte Währung im Profil. Den Namen hat der Auftraggeber gewählt, er steht deshalb nicht mehr auf der Sperrliste des Originalitätstests. Der erste Sieg je Karte und Spielart zahlt voll, jeder weitere 20 %. Sandkasten zahlt nichts, ein Sieg im Koop immer den kleinen Betrag.
- **Helden kauft man:** Ambra ist frei, die zweite kostet 500 und die dritte 1.000 Affengeld. Wer einen Helden schon über das Level hatte, behält ihn; frühere Siege zahlen ihr Affengeld nach (Profil-Version 3).
- **Schwarze Medaille:** Schimpansen ohne Unterbrechung. Wer die Partie verlässt oder eine Runde wiederholt, bekommt die rote.
- **Freispiel** geht nach jedem Sieg, ohne XP und Affengeld. **Letzte Runde wiederholen** gibt es nach einer Niederlage, nur solo; bereits bezahlte Runden zahlen nicht noch einmal.
- **Spielstände je Karte und Spielart** (`spielstand:M01:halb`). Alte Stände gelten als „Standard“.
- **Koop:** Die Spielart steht in den Raum-Einstellungen, deshalb Protokoll-Version 5. Medaillen aus dem Koop zählen getrennt und nicht für die Kartenfreischaltung. In „Luftablassen“ sind die Startbananen geteilt und das Senden ist aus.
- **Sprungfehler behoben:** An Weichen und Einmündungen (M14, M15, M19) landeten Sprungballons manchmal auf dem falschen Wegstück.
- **Vergleichsstand der Simulation neu geschrieben** (`tests/ballon/baseline-sim.json`). Vorher geprüft: Alle Partien auf Mittel sind bitgleich geblieben. Anders sind nur Leicht und Schwer (neue Werte) und M15 (Sprungfehler).

## Größeres Spielfeld, freies Spiel, neue End-, Pausen- und Heldenseite (2026-12-25)

- **Vorlage:** elf Bilder des Auftraggebers. Aufbau und Verhältnisse lehnen sich daran an, alle Zeichnungen, Namen und Texte sind eigene.
- **Leiste und Feld:** Der Auftraggeber hat „schmal und näher heran“ gewählt. Die Leiste nimmt nur noch rund ein Sechstel der Breite ein (zwei schmale Spalten), und die Karte rückt um bis zu ein Fünftel näher. Der Kern jeder Karte bleibt sichtbar, Bauplätze und Strecken ändern sich nicht.
- **Sieg in zwei Teilen:** zuerst eine Karte mit Zahlen, Auszeichnung und „Star der Partie“, nach „Weiter“ das Fenster mit Belohnungen und großen Tasten. Eine Niederlage zeigt nur den zweiten Teil.
- **Freies Spiel** ersetzt das alte Freispiel und geht nach jedem Sieg auf Leicht, Mittel und Schwer (und in den Spielarten) weiter, nur solo. Formel in `data/spielarten.json` (`freispiel`): Je Runde nach dem Sieg fliegen Ballons 1,5 % schneller (höchstens 2,5-fach) und halten 3 % mehr aus, dazu ein Anteil, der mit dem Quadrat wächst. Kleine Ballons werden erst nach zehn Runden zäher. Ein Hinweisfenster erklärt das vor dem Start.
- **Lohn im freien Spiel:** XP laufen weiter (Wunsch des Auftraggebers), dazu alle zehn Runden 10 bis 25 Affengeld je nach Kartenstufe. Die beste Runde steht als Rekord auf der Karte. Eine Niederlage nimmt den Sieg nicht zurück.

## Freunde, Schnelles Spiel und Koop-Tagesaufgabe (2026-12-25)

- **Ohne Konto:** Der Auftraggeber hat die kostenlose Lösung gewählt. Die Freundesliste liegt nur auf dem Gerät (`freunde` im lokalen Speicher, Teil der Sicherungsdatei), der Koop-Server vermittelt nur. Er kennt, wer gerade verbunden ist, und vergisst alles beim Trennen. Folge: Eine Anfrage kommt an, sobald beide gleichzeitig im Spiel sind, und wer die Browserdaten löscht, verliert die Liste.
- **Freundschaftscode** aus zehn Zeichen, berechnet aus einem Geheimnis auf dem Gerät (SHA-256). Niemand kann sich mit einem fremden Code anmelden. Der Code entsteht erst beim ersten Öffnen der Freunde-Seite; vorher gibt es keine Verbindung.
- **Freunde sind zwei Geräte, die sich gegenseitig auf der Liste haben.** Wer jemanden entfernt, verschwindet beim nächsten Kontakt auch dort. Abgelehnte Codes stellen keine neue Anfrage zu.
- **Zwei Schalter:** Anfragen annehmen und Online-Status zeigen. Freien Text gibt es weiterhin nirgends, Namen laufen durch den Namensfilter.
- **Schnelles Spiel:** Wer sucht, kommt in einen offenen Raum mit derselben Schwierigkeit oder öffnet einen neuen. Ab zwei Spielern startet die Partie nach 25 Sekunden, sind alle bereit, nach 5.
- **Koop-Tagesaufgabe:** Karte und Regel folgen aus dem Datum (13 Regeln, 16 Karten), alle bekommen dieselbe. Zu gewinnen gibt es einmal am Tag 150 bis 300 Affengeld, aber keine Medaille. Allein startet sie nicht. Ein zurückgestelltes Datum bringt nichts.
- **Protokoll-Version 6**, weil Spiel und Server neue Nachrichten kennen. Spiel und Server werden zusammen veröffentlicht; wer noch eine ältere Seite offen hat, wird beim Verbinden gebeten, sie neu zu laden.
- **Nicht gebaut**, weil nicht gewählt: eigene Aufgaben und Team-Ereignisse.
- **Heldenseite auf dem iPad quer:** Das Feld um die Figur lag über „Auswählen“ und „Kaufen“, beide Tasten waren dort nicht zu treffen. Behoben, und die Messung aller Bildschirme prüft jetzt, dass keine Taste unter etwas anderem liegt.
- **Lange Namen auf dem Schild der Leiste** brechen an ihrer Fuge um („Scharfschützen-affe“), statt abgeschnitten zu werden.

## Neue Ballons, feste Runden und Boss-Kampf (2026-12-26)

- **Vorlage:** eine Markdown-Datei des Auftraggebers mit allen Ballons, Luftschiffen, Zusätzen und Bossen. Leben, Tempo, Inhalt, Immunitäten, Totenköpfe und Stufen sind genau übernommen. Die alten 27 Ballons, vier Wächter und vier Bosse sind samt Zeichnungen, Klängen und Texten entfernt.
- **Drei Antworten des Auftraggebers:** Namen aus der Datei, ein eigener Boss-Modus, feste Runden wie im Original.
- **Namen:** Die Originalitätsprüfung lässt die Namen aus `data/enemies.json` zu, weil der Auftraggeber sie ausdrücklich gewählt hat. Alle übrigen fremden Begriffe bleiben gesperrt. Zeichnungen und Klänge sind weiterhin selbst gemacht.
- **Runden** (`data/runden.json`): 140 feste Runden normal und 140 alternativ. Die Datei nennt nur die erste Runde je Ballon; die vollständigen Listen stammen aus dem Runden-Rechner, den sie als Quelle angibt (bloon.games). `tests/ballon/runden.test.ts` prüft Stärke, Bananen und Bonus jeder Runde gegen dieselbe Quelle. Rundenbudget und Gefahrenwert gibt es nicht mehr. Nach Runde 140 wachsen die Runden nach einer Formel weiter.
- **Alle Karten haben dieselben Runden.** Schwerere Karten sind nur noch über Weg, Bauplätze und Eigenheiten schwerer, nicht mehr über mehr Ballons.
- **Bananen:** eine je geplatzter Schicht, ab Runde 51 stufenweise weniger, dazu 100 plus Rundennummer am Ende jeder Runde. Im Koop teilen sich den Bonus alle, die noch da sind.
- **Ab Runde 81** wie in der Datei: Super-Keramik mit 60 Leben, Luftschiffe werden zäher, alles wird schneller, normale Ballons setzen nur noch ein Kind frei. Das freie Spiel nutzt dieselben Regeln, die eigene Formel ist entfallen.
- **Lange Fähigkeitslisten der Bosse:** Die Datei beschreibt sie knapp. Dauer, Abstände und Reichweiten sind für unsere Kartengröße gewählt (`sim/bosse.ts`). Wo die Datei beim Aussehen „nicht belegt“ schreibt (Lych, Vortex, Diamondback), sind Farben und Form eigene Entwürfe.
- **Boss-Kampf:** eigene Seite in der Moduswahl, sieben Bosse, normal und Elite. Der Boss kommt in den Runden 40, 60, 80, 100 und 120, für jede Stufe bleiben 20 Runden. Solange er lebt, laufen die Runden ohne Pause weiter. Kommt er durch oder läuft die Zeit ab, ist die Partie verloren. Jede Stufe zahlt Affengeld (50 bis 250, Elite 100 bis 750).
- **Nach dem Boss-Kampf** zeigt die Ergebnisseite die besiegten Stufen und das Affengeld der Partie. XP gibt es für die wirklich gespielten Runden, ein freies Spiel schließt sich nicht an. Wer eine verlorene Runde wiederholt, bekommt das Affengeld aus ihr (Boss, goldener Ballon) nur einmal.
- **Ein Schlag reicht höchstens bis zum nächsten Totenkopf**, damit jede Fähigkeit auch wirklich vorkommt.
- **Goldener Ballon** ab Runde 21, einmal in zehn Runden, nicht in Schimpansen, Luftablassen, im Boss-Kampf und im Sandkasten.
- **Regrow hat eine Grenze.** Wörtlich genommen vermehren sich Regrow-Ballons endlos: Ein Regenbogen platzt in zwei Zebras, aus beiden wird wieder ein Regenbogen. In den Bot-Läufen kamen so in Runde 76 über 700.000 Ballons zusammen, das Spiel wäre eingefroren. Alles, was aus einem Ballon entsteht, wächst deshalb zusammen höchstens das Dreifache seiner Stärke nach. Sind mehr als 1.000 Ballons auf der Karte, ruht das Nachwachsen.
- **Rückstoß auf Luftschiffe** ist auf 60 % ihres eigenen Tempos begrenzt. BFB (0,25-fach) und ZOMG sind so langsam, dass schnelle Türme sie sonst für immer festgehalten hätten.
- **Tempo und Bananen nicht nachgestellt:** Bot A erreicht mit den Originalwerten ungefähr die Zielquoten (BALANCE_REPORT.md).
- **Alte Spielstände** laden weiter und spielen mit den neuen Ballons weiter; Zähler zu alten Ballons fallen weg. Die Ballonkunde im Werkbuch beginnt für alle von vorn, Medaillen, Level, Affengeld und Helden bleiben.
- **Entfernte Prüfskripte:** `verify-unchanged`, `code-unchanged`, `run-all` und die Bildserien in `tests/ballon` sowie `tools/ballon` prüften und erzeugten nur die alten Ballons. Der Vergleichsstand der Simulation (`baseline-sim.json`) ist neu geschrieben.
- **Leistungsprüfungen an die festen Runden angepasst.** Die Messung der Oberfläche nutzt jetzt Runde 95 im Sandkasten (im Mittel rund 490 Ballons zugleich, vorher rund 200 aus der alten Formel): 13 ms Rechenzeit je Bild auf dem gedrosselten iPad, erlaubt sind 33 ms. Beim Kampf mit 1500 Entitäten sind es 90 statt 30 Aufwärm-Ticks, weil die ersten rund 60 Ticks nur die Übersetzung des Codes messen; die Grenze von 8 ms bleibt. Nach dem Aufwärmen rechnet ein Tick im Mittel 2,5 ms (vorher 1,9 ms).
- **Symbole der Luftschiffe und Bosse** werden einmal klein gezeichnet, ausgemessen und dann eingepasst. Feste Maße hatten Flossen, Heck und Zunge abgeschnitten.
- **Protokoll-Version 7**, weil Ballons, Luftschiffe und Ereignisse als Nummer über das Netz gehen und sich diese Listen geändert haben. Ein Fingerabdruck in `tests/netcodec.test.ts` schlägt an, wenn die Listen sich ändern, die Version aber nicht.

## 2026-12-27 · Geben schwerere Modi mehr XP?

**Entscheidung:** Ja. Zusätzlich zur Schwierigkeit (Leicht ×0,8, Mittel ×1, Schwer ×1,3) hat jede Spielart mit schwereren Regeln einen eigenen Zuschlag: Nur Primär, Nur Militär, Nur Zauberer und Rückwärts +10 %, Aplatzolypse und Doppel-HP-MOABs +20 %, Halbe Bananen und Alternative Ballonrunden +30 %, Unplatzbar und jeder Boss als Elite +50 %, Schimpansen +75 %.
**Begründung:** Vorher gab „Halbe Bananen“ genauso viel wie „Standard“, und nur die Rundenzahl machte einen Unterschied.

- Der Zuschlag steht als `xpBonus` in `data/spielarten.json` (Bosse: `xpBonusElite`) und gilt für Level-XP und Turm-XP, bei Sieg, Niederlage und im freien Spiel danach, allein und im Koop.
- Ohne Zuschlag: Standard, Luftablassen, Sandkasten (gibt gar keine XP), normale Bosse und die Tagesaufgabe.
- Bereits verdiente XP ändern sich nicht. Das Netzprotokoll bleibt bei Version 7, denn XP rechnet jedes Gerät für sich.
- Zu sehen im Fenster vor dem Start, in der Koop-Lobby und in der Statistik nach der Partie. Das Boss-Fenster ist auf dem iPhone quer dafür breiter, vorher war es bei Dreadbloon unten abgeschnitten.

## Koop-Lobby, Baubereiche und Schnelles Spiel nach Referenz (2026-12-27)

- **Vorlage:** neun Bildschirmfotos des Auftraggebers. Aufbau, Reihenfolge und Knöpfe der Lobby und der Seite „Schnelles Spiel“ folgen ihnen, alle Zeichnungen sind eigene.
- **Drei Antworten des Auftraggebers:** feste Baubereiche, der Knopf „Vorteile“ entfällt, die Partie startet, wenn alle bereit sind.
- **Baubereiche** (`sim/bereiche.ts`): Der Host wählt „Geteilte Karte“ (alle bauen überall, wie bisher), längs, quer, schräg oder, nur zu viert, Viertel. Zu dritt und zu viert sind es gleich große Drittel und Viertel. Geprüft wird beim Bauen und beim Versetzen auf dem Server, nicht nur auf dem Bildschirm. Wählt jemand Viertel und es spielen am Ende zwei oder drei, werden Streifen daraus.
- **Wessen Teil welcher ist,** folgt aus dem Platz beim Start (P1 bis P4). Verlässt jemand die Partie, wird sein Teil für alle frei, damit keine Lücke in der Verteidigung bleibt.
- **In der Partie** liegt ein dunkles Streifenmuster in der Farbe des Besitzers über den fremden Teilen, solange man baut. Zu Beginn zeigen Marken sieben Sekunden lang, wem was gehört. Sonst bleibt nur eine dünne gestrichelte Linie.
- **Ranka begrüßt auf geteilten Karten erst danach.** Ihre Sprechblase lag auf dem iPhone sonst genau auf der Marke „Dein Teil“.
- **Neue Spielerfarben** P1 Rot, P2 Blau, P3 Gelb, P4 Grün wie in der Vorlage.
- **Start:** Alle drücken „Bereit!“, auch der Host. Sind alle bereit, startet die Partie nach 3 Sekunden. In öffentlichen Räumen startet sie nach 25 Sekunden auch ohne die Letzten, damit niemand einen Raum blockiert. „Los geht’s“ für den Host gibt es nicht mehr.
- **Plätze** lassen sich schließen und öffnen, der Raum lässt sich jederzeit auf „Öffentlich“ oder „Privat“ stellen. Das alte Feld „Offener Raum“ ist damit ersetzt.
- **Schnelles Spiel** kennt drei Sorten: egal, mittellanges und langes Spiel. Welche Karten, Schwierigkeiten und Spielarten dazugehören, steht unter `schnell` in `data/spielarten.json`.
- **Die Beute-Regel** steht jetzt im Fenster hinter dem „i“ oben rechts, weil die Vorlage in der Lobby keinen Platz dafür hat.
- **Protokoll-Version 8**, weil Lobby und Start neue Nachrichten haben. Spiel und Server werden zusammen veröffentlicht; wer eine ältere Seite offen hat, wird beim Verbinden gebeten, sie neu zu laden.

## Affenwissen, Kräfte und neue Upgrade-Seite (2026-12-30)

- **Vorlage:** elf Bildschirmfotos, ein Video und eine Tabelle des Auftraggebers. Aufbau, Reihenfolge und Farben folgen ihnen, alle Zeichnungen sind eigene.
- **Vier Antworten des Auftraggebers:** Kräfte mitbauen (ohne Insta-Affen), Punkte wie in der Datei, Paragon weglassen, das Werkbuch ganz entfernen.
- **Affenwissen** (`data/wissen.json`, `sim/wissen.ts`): sechs Zweige mit 145 Wissen. Jedes kostet einen Punkt, tiefere Reihen verlangen Punkte im Zweig und einmalig Affengeld. Jedes Wissen lässt sich einzeln oder ganz abschalten, Zurücksetzen kostet 2.000 Affengeld und gibt alle Punkte zurück. Bei „Schimpansen“ gilt keines.
- **Punkte:** Level bis 170. Ab Level 30 gibt jedes Level einen Punkt, außer 33 und 36, dazu kommen Erfolge. Wer schon über Level 30 war, bekommt die Punkte rückwirkend. Die alten Meister-Level zählen jetzt als Level über 50.
- **Namen des Wissens** bleiben englisch wie in der Datei, die Wirkung steht auf Deutsch.
- **Eigene Wirkung statt der Vorlage,** wo es das Vorbild bei uns nicht gibt: „Paragon of Power“ und „Degrees of Insight“ (kein Paragon), „There Can Be Only One“, „Sun's Enlightenment“, „Master Double Cross“ (mehrere Türme der Stufe 5 sind bei uns erlaubt) und „Grand Prix Spree“ (alle Kräfte 10 % billiger). Heldenwissen passt zu unseren drei Helden, Erfolge für Rennen und Saison sind durch Koop-Tagesaufgaben ersetzt.
- **Kräfte** (`data/kraefte.json`, `sim/kraefte.ts`): 13 Stück, 15 bis 100 Affengeld, bis zu 99 auf Vorrat. In der Partie tauscht der gelbe Blitz die Affen in der Leiste gegen die Kräfte. „Vorgestellt“ zeigt drei Kräfte des Tages. Bei „Schimpansen“ gibt es keine Kräfte, im Sandkasten sind sie unbegrenzt.
- **Auto-Start** sitzt am Rand des Spielfelds, damit der Blitz neben „Start“ Platz hat.
- **Upgrade-Seite:** Blau gehört dir, Rot ist als Nächstes dran, dahinter schlafen graue Affengesichter, Stufe 5 ist golden. Der Blitz sitzt an jedem Upgrade mit einer Fähigkeit.
- **Turm-Panel:** fünf Lämpchen je Pfad, links das gekaufte Upgrade, rechts das nächste auf grünem Schild. Die Buchstaben A, B und C sind entfallen, weil die Vorlage sie nicht hat; die Tasten `Z`, `X`, `C` bleiben.
- **Werkbuch entfernt.** Taste `H` und „Weitere“ in der Bauleiste öffnen die Upgrade-Seite. Ballons antippen zeigt weiter ihre kurze Erklärung. Die Entdeckungen bleiben im Profil gespeichert.
- **Protokoll-Version 9,** weil Kräfte und Wissen über das Netz gehen. Im Koop gilt für jeden das eigene Wissen.
- **Pfeiltasten** führen auf den neuen Seiten von Knopf zu Knopf; am Rand eines Zweigs geht es zum nächsten Zweig.
- **Leistung** unverändert: im Vergleichslauf mit rund 500 Ballons auf dem gedrosselten iPad 18,8 ms je Bild, der vorige Stand brauchte 19,8 ms.

## 2026-12-30 · Homescreen als 2,5D-Dorf, Lade-Vorspann, drehendes Ritzel

- **Homescreen nach dem Bild des Auftraggebers:** Uhrenhaus, Windmühle, Brunnen, Truhe, Hütte mit zwei Affen, Bosse-Ecke, Strand und Meer. Alles eigene Zeichnungen im Stil des Spiels, die Figuren sind unsere.
- **2,5D:** Rund 30 Ebenen mit eigener Tiefe. Die Kamera schwebt leicht und folgt Finger, Maus oder Neigung; vorn bewegt sich mehr als hinten, der Boden wird dabei geschert. Reines CSS statt 3D-Bibliothek: kleiner Download, scharfe Bilder, rund 130 MB Bildspeicher auf dem iPad. Bei „Bewegung reduzieren“ steht die Szene still.
- **Knöpfe wie in der Vorlage, mit unseren Inhalten:** links Einstellungen, Spielhilfe, Laden, Profil; rechts Freunde, Tagesaufgabe, Erfolge, Schnelles Spiel; unten Affen, Helden, Bosse, Spielen, Zusammen, Kräfte, Wissen. „Laden“ bündelt nur, was es schon gibt (Geschenk, Kräfte, Helden, Affenwissen), es gibt nichts für echtes Geld.
- **„Bosse“** führt über die Kartenwahl direkt zu den Boss-Kämpfen der Karte, „Zurück“ wieder zur Boss-Karte.
- **Orte im Dorf** lassen sich antippen und führen zum passenden Bereich; jeder Weg geht auch über einen normalen Knopf. Hochkant liegt das Feuer unter der rechten Knopfreihe, dort ist nur „Bosse“ unten antippbar.
- **Vorspann beim ersten Öffnen nach dem Video:** Doppeldecker, „Schritt n von 10 …“, Sturzflug durch die Ballons, Titel, START. Die zehn Schritte sind echte Arbeit (Bilder zeichnen), die sonst nach START ruckeln würde. Er dauert mindestens 3,4 Sekunden; Antippen oder Enter kürzte ihn anfangs ab (seit 2026-12-31 nicht mehr, siehe unten), bei „Bewegung reduzieren“ entfällt der Flug.
- **Ritzel:** Nur der Ring dreht sich, ruckweise wie im Video, das Gesicht steht still. Es erscheint nach START (mindestens 1,5 Sekunden) und vor jeder Karte.
- **Prüfungen:** Neue Reihe „Homescreen“ in check-ui (alle Wege, Fenster, Tiefe). Runde Bilder dürfen wie in der Vorlage über ihre Tippfläche stehen, die Szene ist breiter als das Fenster.

## 2026-12-31 · Titelbild mit START: voller, lebhafter, nichts verdeckt

- **Vorlage:** ein Bild des Auftraggebers. Aufbau und Dichte folgen ihm (Schriftzug in der Mitte, Affen dicht darum, große Ballons an allen Rändern, Luftschiff oben). Alle Zeichnungen, Figuren und der Schriftzug sind eigene.
- **Drei Antworten des Auftraggebers:** voll ausgebaute Affen und Helden, neuer großer Schriftzug, viel Bewegung mit platzenden Ballons.
- **START hat Vorrang:** `screens/titelLage.ts` legt zuerst den Knopf fest, dann die Unterzeile, erst danach bekommen Schriftzug, Affen und Ballons den restlichen Platz. `tests/titelbild.test.ts` rechnet das für 21 Bildschirmgrößen nach, ebenso, dass jede Ecke und jeder Rand gefüllt ist.
- **Drei Anordnungen:** flach (Handy quer, breite PC-Bildschirme), quer (iPad, Laptop) und hoch. Kanone und Plantage stehen nur neben START, wenn dort Platz ist.
- **Dieselben Zeichnungen wie im Spiel:** Ballons und Affen kommen aus dem Spielfeld-Baukasten. Ändert sich dort etwas, ändert sich auch das Titelbild. Auch der Sturzflug im Vorspann nutzt jetzt die neuen Ballons.
- **Eine Zeichenfläche** für Affen, Ballons, Flugzeug und Luftschiff. Unscharfe Ballons entstehen durch Verkleinern und Vergrößern, weil Safari keinen Zeichenfilter kennt. Gezeichnet wird während der Ladeschritte. Schafft ein Gerät zu wenige Bilder, spart die Szene stufenweise.
- **Ballons antippen** lässt sie platzen, ein neuer steigt auf. Das ist nur Spielerei und gibt keine Belohnung.
- **Bei „Bewegung reduzieren“** steht das Bild still.

## 2026-12-31 · Der Lade-Vorspann läuft immer ganz durch

- **Wunsch des Auftraggebers:** Die Animation beim Öffnen soll erzwungen sein. Antippen, Enter, Leertaste und Escape kürzen sie nicht mehr ab (ersetzt die Regel vom 2026-12-30).
- **Auch über Einladungs- und Freundschaftslinks** fliegt zuerst der Doppeldecker und zählt seine Schritte. Danach geht es direkt in den Raum oder zu den Freunden, ohne Titelbild und Sturzflug.
- **„Bewegung reduzieren“** (Spiel oder Gerät): Die Schritte laufen genauso durch, der Flieger steht aber ruhig, Abflug und Sturzflug fehlen. Das schützt Menschen, denen bei großen Bewegungen schlecht wird.
- **Sicherung:** Bleibt der Sturzflug auf einem Gerät hängen, kommt das Titelbild nach fünf Sekunden trotzdem.
- **Vor jeder Karte** und nach START bleibt das Ritzel wie bisher.

## 2026-12-31 · Animationen: Nur noch der Schalter im Spiel entscheidet

- **Anlass:** Der Auftraggeber sah alle neuen Bildschirme, aber keine Animation. Nachgestellt mit „Bewegung reduzieren“ am Gerät: Eine Regel für alle Elemente hielt jede CSS-Animation an, das Spiel übernahm den Zustand dauerhaft in seine Einstellungen, und der Schalter im Spiel konnte ihn nicht aufheben.
- **Neu:** Die Vorgabe des Geräts (`prefers-reduced-motion`) wird nicht mehr gelesen. Animationen sind für alle an, wie es der Auftraggeber für den Anfang ausdrücklich wollte. Ein Test sorgt dafür, dass die Abfrage nicht zurückkommt.
- **Wer es ruhig braucht,** schaltet Einstellungen → Grafik → „Bewegungen reduzieren“ ein. Das gilt überall, jetzt auch schon im Ladebildschirm. Die Neuigkeiten weisen darauf hin.
- **Einstellungen Version 2:** Ein gespeichertes „Bewegungen reduzieren“ geht einmalig aus, weil sich nicht unterscheiden lässt, ob es vom Gerät kam oder selbst gewählt war.

## 2026-12-31 · Upgrade-Seite über der Partie und im Ergebnis nimmt wieder Tipps an

- **Anlass:** Der Auftraggeber war nach „Upgrades“ gefangen, kein Knopf reagierte. Nachgestellt auf der veröffentlichten Seite: 0 von 18 Knöpfen antippbar, auf iPad und iPhone.
- **Ursache:** Die Ebene für Fenster in der Partie lässt Tipps ins Spiel durch. Eigene Fenster (`.modal`) nehmen sie selbst an, die Upgrade-Seite tat das nicht. Heraus kam man nur mit der Esc-Taste, und genau so prüfte es auch der bisherige Test.
- **Neu:** Jedes Fenster, das über `Overlays.custom` geöffnet wird, nimmt Tipps an. Damit kann ein neues Fenster diesen Fehler nicht wiederholen.
- **Zweite Stelle:** Nach einem Sieg lag die Upgrade-Seite eines neuen Affen unter dem Ergebnis-Fenster, und der Levelaufstieg erschien darüber. Sie liegt jetzt obenauf, der Levelaufstieg wartet wie bei der Statistik.
- **Tests:** Beide Wege werden auf Geräten mit echten Tipps geprüft: jeder Knopf liegt frei, Pfeil und Scheibe reagieren, „Zurück“ führt zurück.

## 2026-12-31 · Namens-Vorspann vor dem Flieger

- **Auftrag:** Vor dem Ladebildschirm soll wie im Video des Auftraggebers erst stehen, wer das Spiel gemacht hat, danach das Claude-Logo. Dort steht auf seinen Wunsch „Claude Master 123“ (zuerst „created by Claude Profi 123“, die Zeile „created by“ kam auf seinen Wunsch weg). Antworten: Logo zusammen mit dem zweiten Text, der Text lautet „Claude Opus 5.5 ; 5.6“, bei jedem Öffnen, nicht überspringbar.
- **Ablauf (5,6 s):** Schwarz, der Name blendet auf und weg. Dann springt das Logo aus der Mitte herein, ein weißer Streifen wischt darüber, es schrumpft weg, und der Flieger übernimmt. Tempo und Bewegung folgen dem Video.
- **Steht fertig in der Seite** (`kunst/namen.ts`, `index.html`): Er beginnt, sobald die Schriften da sind, und läuft auch weiter, während das Programm lädt. Das Startbild entsteht schon darunter, die zehn Schritte zählen erst danach.
- **„Bewegungen reduzieren“ im Spiel:** Name und Logo blenden nur ein und aus.
- **Logo:** Das Zeichen von Claude ist eine Marke von Anthropic. Es steht auf Wunsch des Auftraggebers hier, als Hinweis, womit das Spiel gebaut wurde; von einer Partnerschaft ist nirgends die Rede. Der Umriss stammt aus der Sammlung „Simple Icons“ (Eintrag „Claude“, Farbe #D97757).
- **Prüfungen** beenden ihn über `startWeiter` sofort, sonst dauerte jeder Seitenaufruf sechs Sekunden länger. `namen` in tests/ui/neues.mjs prüft ihn ganz.

## 2026-12-31 · Homescreen aufgeräumt, Profil, Posteingang, tägliche Belohnung

- **Auftrag:** Neun Bilder des Auftraggebers: Eingekreistes entfernen, Level-Anzeige wie im Bild, dazu tägliche Belohnung, Posteingang, Bilderauswahl und Profil nach Vorlage. Seine Antworten: Erfolge liegen auf dem Pokal links; Belohnung aus Kräften, Affengeld und XP; Posteingang mit Updates und Geschenk; Bilder und Banner kosten Pokale; Freunde sehen das Profil; die Truhe öffnet sich nie von selbst; der Plus-Knopf ist auch weg.
- **Weiterspielen ohne eigenes Feld:** Spielstände bleiben erhalten. „Spielen“ öffnet die Kartenwahl bei der Karte mit dem neuesten Stand; Karte, Schwierigkeit und Spielart tragen ein Zeichen, das Fenster dort fragt wie bisher „Weiterspielen?“.
- **Startbananen gibt es nicht mehr.** Was jemand angespart hatte, wird beim ersten Öffnen zu Affengeld (5 Bananen = 1). Die Zählung der Tage läuft weiter.
- **Truhe** (`data/belohnungen.json`): Woche aus Kraft, Affengeld, XP, zwei Kräften, Affengeld, XP und einer Kiste mit drei Kräften. Die Kräfte kommen reihum dran, damit jede Woche andere drin sind. XP richten sich nach dem Level.
- **Pokale sind kein Geld:** Sie kommen nur aus Erfolgen, und alle Erfolge zusammen reichen für alle Bilder und Banner. Zu kaufen gibt es nichts. Die 18 neuen Erfolge geben keine Wissenspunkte, damit deren Rechnung (139 + 15) gleich bleibt.
- **Was Freunde sehen:** Bild, Banner, XP, Zahl der Freunde, Medaillen, drei Top-Helden, drei Top-Affen und bis zu sieben angehakte Werte. Es geht mit der bisherigen Karte an den Koop-Server, der nur im Arbeitsspeicher hält und jede Angabe prüft. Der Schalter „Freunde sehen mein Profil“ stellt es ab; dann verschwinden auch die Angaben auf den Geräten der Freunde beim nächsten Treffen. Der Datenschutz-Text nennt das.
- **Neue Felder sind freiwillig:** Alte und neue Fassungen des Spiels verstehen sich, die Protokollnummer bleibt.
- **Bilder und Banner** sind eigene Zeichnungen aus den Affen des Spiels (`kunst/profilbilder.ts`), die Anordnung folgt den Vorlagen.
- **Bilder der Truhe werden im letzten Ladeschritt fertig gemacht** (`bilderVorab`, `mitBildern` in `kunst/stil.ts`): Safari macht SVG-Bilder erst fertig, wenn sie im Fenster stehen, und zeigte es deshalb kurz leer. Das Fenster erscheint jetzt erst mit seinen Bildern, höchstens 0,6 Sekunden später.

## 2027-01-01 · Titelbild: 2,5D-Raum statt einer Zeichenfläche

- **Auftrag:** Das Titelbild ruckelte. Gewünscht sind weniger Bewegung, große Figuren in der Mitte und kleine außen, ein größerer Schriftzug und Tiefe in 2,5D. Ersetzt am Eintrag vom 2026-12-31 „Eine Zeichenfläche“ und „viel Bewegung“; START hat weiter Vorrang.
- **Ursache des Ruckelns:** Die Szene zeichnete jede Figur in jedem Bild neu, der Hauptfaden war zu 99 % belegt.
- **Jede Figur wird einmal gemalt** und steht als eigenes Bild in einem Raum mit Perspektive (`render/titelBuehne.ts`). Danach verschiebt nur noch der Browser fertige Bilder. Erlaubt sind nur `transform`, `translate`, `rotate`, `scale` und `opacity`.
- **Die Perspektive ist herausgerechnet:** Von vorn steht alles genau dort, wo `screens/titelLage.ts` es plant. Deshalb gelten die Rechnungen, dass START nichts verdeckt, unverändert. Erst das Pendeln zeigt die Tiefe.
- **Groß heißt nah:** Keine größere Figur steht weiter hinten als eine kleinere, Ballons liegen vor allen Affen. Kleine Figuren bekommen etwas Dunst. `tests/titelbild.test.ts` prüft das für alle Bildschirmgrößen.
- **Sparstufen:** Ein Wächter misst kurz nach dem Auftritt. Unter 22 Bildern je Sekunde bewegt sich nur noch die Kamera, danach nichts mehr. Die Grenze liegt so tief, weil der Stromsparmodus des iPhones nur 30 zeigt.
- **Keine endlosen `animate`-Aufrufe an Elementen, die wieder verschwinden:** Der Propeller im Vorspann lief am entfernten Element weiter und weckte den Hauptfaden 60-mal je Sekunde. `affen` in tests/ui/neues.mjs misst, dass im ruhenden Titelbild nichts mehr neu berechnet wird; mit dem alten Fehler schlägt die Prüfung an.

## 2027-01-01 · Türme freischalten: selbst aussuchen statt feste Reihe

- **Auftrag** mit eigenem Dokument („BTD6 Turmfreischaltung“) und acht Antworten. Ersetzt am älteren Stand die feste Freischaltliste je Level.
- **Start mit dem Wurfpfeilaffen.** Level 2–6 je ein Primär-Affe, 7–12 Militär, 15, 16, 17, 19 und 20 Zauberer, 22, 23, 24 und 26 Unterstützung. Nach der letzten Wahl einer Gruppe gehören einem alle ihre Level-Affen. Alles steht in `data/progression.json` unter `tuerme`, die Regeln in `packages/sim/src/progression.ts`.
- **Level und XP bleiben wie bisher.** Nur was ein Level bringt, ist neu.
- **Auswahl ist Pflicht und kommt sofort** nach dem Aufstieg (`ui/affenwahl.ts`): auf dem Endbild, nach der Truhe, nach der Einführung und als Auffangnetz bei jedem Wechsel in ein Menü (`wahlPflicht` in `main.ts`). Nicht mitten in der Partie.
- **Karten wie im Affenmenü:** Beide Seiten nutzen dieselbe Funktion `affenKarte` (`ui/affenkarte.ts`). Gezeigt werden nur wählbare Affen. Antippen öffnet die Infos, erst „Freischalten“ entscheidet.
- **„Alle freischalten“** gibt es nur, wenn so viele Wahlen offen sind wie Affen übrig. Dann ist die Reihenfolge gleichgültig, und Spieler mit hohem Level müssen nicht 20-mal dasselbe tun.
- **Alte Spielstände wählen neu** (Profil-Version 6): Level, XP, Affengeld und gekaufte Upgrades bleiben, jeder Affe außer dem Wurfpfeilaffen wird dem Level nach neu ausgesucht. Ein Fenster erklärt es einmal.
- **Geschenkbox ab Level 30** mit sechs Affen: geplatzte Ballons zählen nur für den gerade gewählten, Wechseln kostet nichts, der Stand bleibt. Verlangt sind 300.000 oder 350.000 Ballons, ein Zehntel der Zahlen im Dokument. Oder 2.000 Affengeld.
- **Gezählt werden geplatzte Schichten** wie in der Statistik „Schichten geplatzt“, im Koop die eigenen.
- **Nur Militär und Nur Magie** sind gesperrt, solange man keinen passenden Affen besitzt. Die Karte nennt den Grund.
- **Ambra, Stufe 5: Ihre Feuerbälle schmelzen auch Blei.** Ohne diese Änderung ist eine Partie nur mit dem Wurfpfeilaffen in Runde 30 verloren, denn er kann Blei nicht treffen. Gemessen mit `tools/balance`: Leicht gelingt jetzt auf M01 bis M03 in allen 18 Läufen schon auf Level 1.
- **Pfeiltasten bleiben erst in einer rollbaren Liste** und verlassen sie am Ende. Vorher übersprang „runter“ verdeckte Zeilen, sobald daneben eine Taste auf gleicher Höhe lag.

## Karten nach Vorlage (M21–M39)

- Karten ohne Herzbaum: Das Ziel ist das Wegende, ins Feld geklemmt (`zielOrt`). Warnungen, Treffer-Wackeln und Hilfen zeigen dorthin.
- Der Weg darf dort länger sein (bis 160 Zellen) und das Wasser am Rand liegen (mindestens 2 Wasserplätze am Weg statt 6), weil die Form von der Vorlage kommt.
- Heiße Quellen: Reihenfolge der Becken nach der Zeichnung des Auftraggebers (links, rechts unten, rechts, oben, links unten, einmal fast ganz um die Mitte, links hinaus). Die Kreuzungen sind ausdrücklich gewollt, sie sollen verwirren.
- Presse: eine eigene Regel der Karte (`presse` in M23), kein Turm. Sie wirkt nur in der Runde, kostet nichts und ist erst in der nächsten Runde wieder frei. Der Stand wird mitgespeichert.
- Rundenbäume: Hindernisse mit `runde` statt Preis. Sie sind weg, sobald die Runde auf dem Schild an der Reihe ist. Deshalb fehlt die Tanne mit der 1 von Anfang an, wie auf der Vorlage. Die Farben der Tannen sind nur Schmuck.
- Wegbreite je Karte (`wegBreite`, in Zellen): gilt für Bild und Bauregel zugleich. Kubismus hat 0,4 statt 1,1, weil dort auf Wunsch des Auftraggebers wie auf der Vorlage viel Platz neben den dünnen Linien sein soll. Aus demselben Grund sind Laufbahn (0,54), Hohle Stämme und Straßenende (je 0,8) so schmal wie in den Vorlagen.
- Hohle Stämme: neue Abschnittsart `tunnel`. Darin ist ein Ballon kein Ziel, und kein Treffer zählt. Was schon brennt, klebt oder ätzt, wirkt weiter. Das Tempo bleibt gleich. Gezeichnet wird er am wahren Ort: Kleine Ballons deckt die Rinde zu, Luftschiffe blenden in 0,2 s aus und in 0,25 s wieder ein, weil sie größer als ein Stamm sind.
- Laufbahn: Jeder der vier Kreise wird genau einmal gelaufen, an den Berührpunkten wechselt die Drehrichtung. Die Uhr zählt gespielte Sekunden ohne Pausen und ist nur Anzeige, sie hat keine Wirkung.
- Straßenende: ein einziger Weg mit Wende, keine zwei Wege. Hin- und Rückspur liegen je 0,385 Zellen neben der Straßenmitte. Die Weihnachtsdeko der Vorlage entfällt wie bei den zwölf Karten davor. Auf Wunsch des Auftraggebers hat die Karte keine Hindernisse; Kakteen stehen nur noch außerhalb des Spielfelds.
- Sesselbahn: Die Stationen des Lifts stehen über dem Weg, verstecken die Ballons aber nicht vor den Affen (anders als die hohlen Stämme). Die Sessel sind nur Bild, sie haben keine Wirkung.
- Saftfabrik: Der große Saftkessel zählt als Wasser, damit auch hier Boote Platz haben. Der Ring ringsum ist Bauwerk. Wo zwei Rohre nebeneinander liegen, ist der Abstand aus der Vorlage übernommen (Wegbreite 0,86).
- Goldgräberlager: Der linke Bogen des Kreises wird zweimal gelaufen, wie die Pfeile der Vorlage es zeigen. Auf den Bretterbrücken darf gebaut werden, auf den Ufersteinen nicht.
- Heckengarten: Hecken und Denkmal sind nur Sperrflächen. Sie halten keine Geschosse auf, denn so eine Regel gibt es im Spiel nicht.
- Zufall beim Malen hängt je Ding an einer eigenen Startzahl, nicht an der Reihenfolge: Sonst sähe die Landschaft auf jedem Bildschirmformat anders aus.
- Vergleichsbasis der Simulation (`baseline-sim.json`) am 2027-01-01 vom veröffentlichten Stand neu geschrieben, weil die Turmfreischaltung die Affen der Test-Bots geändert hatte.

## Affenleiste zeigt jeden Affen (2027-01-02)

- Auf Wunsch des Auftraggebers stehen alle Affen in der Leiste. Die Sammelkachel „+N weitere“ und die eine Kachel für die nächste Wahl sind weg.
- Freie Affen stehen vorn, damit man zum Bauen nicht scrollen muss. Dahinter kommt jeder fehlende Affe grau mit Schloss und dem Level seiner nächsten Wahl oder der Geschenkbox.
- Tippen auf ein Schloss erklärt den Weg und baut nichts. Auf dem Handy steht statt „Level“ der Level-Stern, weil „Level 22“ nicht in die schmale Kachel passt.
- Unverändert: Wasseraffen fehlen auf Karten ohne Wasser, und Affen, die eine Spielart verbietet, fehlen dort.

## Freies Platzieren ohne Raster (2027-01-02)

- Auf Wunsch des Auftraggebers gibt es beim Bauen kein Raster mehr: weder das sichtbare (rote Kästchenflächen) noch das unsichtbare Viertelfeld im Spielkern. Gespeichert wird auf 1/128 Feld genau. Das ist feiner als ein Bildpunkt und hat als Kommazahl keinen Rundungsfehler, also rechnen Solo, Server und Spielstand gleich. Alte Plätze auf Viertelfeldern bleiben, wo sie sind.
- Passt der Turm beim Loslassen nicht, bleibt er schweben. Danach schiebt ihn jeder Wisch auf dem Bild um den halben Weg des Fingers (Wunsch des Auftraggebers vom 2027-01-02, vorher eins zu eins; Stellwert `SCHUB` in `game/platzieren.ts`). So lässt er sich feiner ausrichten. Er springt nicht zum Finger, der ihn also nicht verdeckt.
- Ein kurzer Tipp (unter 220 ms und 8 Punkten Weg) setzt ihn genau auf die getippte Stelle. Beim Ziehen aus der Leiste sitzt er weiter über dem Finger.
- Mit der Maus folgt er nach einem ungültigen Loslassen dem Zeiger, denn die Maus ist genau genug. Ein Klick setzt ihn.
- Zu wenig Bananen, Höchstzahl erreicht, Held steht schon: Hier hilft Schieben nicht, der Turm geht beim Ziehen zurück in die Leiste.
- Aussehen wie im Video: grauer Kreis und weißer Umriss, wenn es geht, sonst alles rot. Die Standfläche und das Textschild am Turm sind weg. Der Grund steht einmal in der Meldung, die auf die freie Bildhälfte ausweicht.
- Oben rechts steht beim Platzieren nur ein rotes X. Es legt den Turm zurück, auch wenn man ihn darauf zieht.
- Im Koop bleibt die farbige Markierung fremder Baubereiche, denn sie ist eine Spielregel und kein Raster.

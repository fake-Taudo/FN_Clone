# Balance-Bericht

Erzeugt mit `npm run balance` am 2027-01-01 aus 1.680 simulierten Solo-Partien.

## Methode

Der Simulator (`tools/balance`) spielt komplette Partien headless mit der echten Spiel-Simulation (60 Ticks/s, gleiche Runden, gleiche Regeln).

- **Bot A „Allrounder“** bewertet jeden Kauf nach Nutzen pro Banane. Grundlage ist eine Messtabelle mit dem Schaden je Turm und Ausbaustand in zwei Szenarien: dichter Strom und einzelnes zähes Ziel. Jeder Turm bekommt beim Bau einen Ausbauplan (ein Pfad bis 5, einer bis 2). Den Standort wählt der Bot nach Wegabdeckung. Er reagiert auf Camo und Immunitäten der nächsten Runden. Sein erster Turm kostet höchstens die Hälfte der Bananen. Vor Luftschiffen schätzt er seine Bereitschaft und stärkt gezielt den Einzelschaden. Fähigkeiten setzt er bei großen Pulks und Luftschiffen ein.
- **Bot B „Spezialist“** spielt genauso, nutzt pro Partie aber nur 3–4 Turmtypen und holt sich ein Erkennungs-Upgrade erst, wenn Camo-Ballons drohen.
- **Bot C „Schwach“** baut nur zwischen den Runden. Er setzt zufällige Türme auf mittelmäßige Plätze und kauft Upgrades ohne Plan bis höchstens Stufe 3. Fähigkeiten nutzt er nicht, und er hält immer Bananen zurück.
- **Werkbank-Level der Bots:** Level der Karte (mindestens das Modus-Level) plus 4. Ein Bot hat also die Türme, die ein Spieler auf dieser Karte freigeschaltet hätte.
- **Läufe:** je Zelle (Modus × Kartenklasse) reihum über alle Karten der Klasse, jeweils mit eigenem Seed. Bot A: 100 Läufe je Zelle.

## Siegquoten Bot A („Allrounder“)

Ziel in Klammern. ⚠ markiert eine Abweichung über 15 Prozentpunkte.

| Modus | Anfänger | Mittel | Fortgeschritten | Experte |
|---|---:|---:|---:|---:|
| Leicht | 100 % (90) | 100 % (85) | 100 % (75) ⚠ | 100 % (55) ⚠ |
| Mittel | 100 % (75) ⚠ | 66 % (65) | 100 % (50) ⚠ | 86 % (30) ⚠ |
| Schwer | 100 % (45) ⚠ | 67 % (35) ⚠ | 91 % (25) ⚠ | 38 % (10) ⚠ |

Ø erreichte Runde: Leicht R40, Mittel R57, Schwer R78.

## Siegquoten Bot B („Spezialist“)

| Modus | Anfänger | Mittel | Fortgeschritten | Experte |
|---|---:|---:|---:|---:|
| Leicht | 95 % | 75 % | 85 % | 80 % |
| Mittel | 90 % | 55 % | 50 % | 75 % |
| Schwer | 65 % | 30 % | 35 % | 45 % |

Ø erreichte Runde: Leicht R39, Mittel R53, Schwer R55.

## Siegquoten Bot C („Schwach“)

| Modus | Anfänger | Mittel | Fortgeschritten | Experte |
|---|---:|---:|---:|---:|
| Leicht | 85 % | 85 % | 80 % | 30 % |
| Mittel | 10 % | 5 % | 5 % | 10 % |
| Schwer | 0 % | 0 % | 5 % | 0 % |

Ø erreichte Runde: Leicht R35, Mittel R31, Schwer R24.

## Siegquote je Karte (Bot A)

Bot A entscheidet nach seiner Messtabelle und spielt eine Karte deshalb sehr gleichförmig: Viele Karten gewinnt er fast immer oder fast nie. Die Quote einer Kartenklasse ist das Mittel ihrer Karten. In Klammern: Läufe und Ø erreichte Runde.

| Karte | Klasse | Wege | Leicht | Mittel | Schwer |
|---|---|---:|---:|---:|---:|
| M01 Steinweg-Wiese | Anfänger | 1 | 100 % (25, R40) | 100 % (25, R60) | 100 % (25, R80) |
| M02 Riesenstumpf | Anfänger | 1 | 100 % (25, R40) | 100 % (25, R60) | 100 % (25, R80) |
| M03 Bachlauf | Anfänger | 1 | 100 % (25, R40) | 100 % (25, R60) | 100 % (25, R80) |
| M04 Kaktusstadt | Anfänger | 1 | 100 % (25, R40) | 100 % (25, R60) | 100 % (25, R80) |
| M05 Regenwald-Terrassen | Mittel | 2 | 100 % (34, R40) | 0 % (34, R30) | 12 % (34, R66) |
| M06 Algen-Lagune | Mittel | 2 | 100 % (33, R40) | 100 % (33, R60) | 94 % (33, R80) |
| M07 Tempel der Kabel | Mittel | 3 | 100 % (33, R40) | 100 % (33, R60) | 97 % (33, R80) |
| M08 Vulkanwerk | Fortgeschritten | 3 | 100 % (12, R40) | 100 % (12, R60) | 75 % (12, R80) |
| M09 Mondsee | Fortgeschritten | 2 | 100 % (11, R40) | 100 % (11, R60) | 100 % (11, R80) |
| M10 Zahnradstadt | Fortgeschritten | 3 | 100 % (11, R40) | 100 % (11, R60) | 100 % (11, R80) |
| M11 Schneegipfel-Observatorium | Fortgeschritten | 2 | 100 % (11, R40) | 100 % (11, R60) | 91 % (11, R80) |
| M12 Wüstenstraße | Fortgeschritten | 3 | 100 % (11, R40) | 100 % (11, R60) | 100 % (11, R80) |
| M13 Orbit-Dock | Fortgeschritten | 4 | 100 % (11, R40) | 100 % (11, R60) | 82 % (11, R76) |
| M14 Kristallhöhlen | Fortgeschritten | 4 | 100 % (11, R40) | 100 % (11, R60) | 82 % (11, R80) |
| M15 Mangroven-Delta | Fortgeschritten | 5 | 100 % (11, R40) | 100 % (11, R60) | 91 % (11, R80) |
| M16 Nachtmarkt der Lichter | Fortgeschritten | 3 | 100 % (11, R40) | 100 % (11, R60) | 100 % (11, R80) |
| M17 Schrottfriedhof | Experte | 3 | 100 % (25, R40) | 44 % (25, R55) | 8 % (25, R71) |
| M18 Kronendach-Netzwerk | Experte | 4 | 100 % (25, R40) | 100 % (25, R60) | 44 % (25, R79) |
| M19 Sturmklippen-Leuchtturm | Experte | 3 | 100 % (25, R40) | 100 % (25, R60) | 72 % (25, R79) |
| M20 Das Grauwerk-Hauptwerk | Experte | 6 | 100 % (25, R40) | 100 % (25, R60) | 28 % (25, R78) |

## Verlauf (Bot A)

Leben: Mittel über alle Partien, eine verlorene Partie zählt ab der Niederlage mit 0. Bananen: unverbrauchte Bananen am Rundenende, gemittelt über die Partien, die die Runde noch spielen.

### Leicht

![Verbleibende Leben je Runde, Leicht](docs/balance/leben-leicht.svg)

![Bananen im Besitz je Runde, Leicht](docs/balance/kerne-leicht.svg)

| Kartenklasse | R10 Leben / Bananen | R20 Leben / Bananen | R30 Leben / Bananen | R40 Leben / Bananen |
|---|---:|---:|---:|---:|
| Anfänger | 200 / 203 | 200 / 216 | 200 / 228 | 200 / 498 |
| Mittel | 200 / 225 | 200 / 410 | 146 / 197 | 146 / 436 |
| Fortgeschritten | 200 / 214 | 200 / 318 | 200 / 229 | 200 / 507 |
| Experte | 200 / 374 | 199 / 355 | 199 / 330 | 199 / 464 |

### Mittel

![Verbleibende Leben je Runde, Mittel](docs/balance/leben-mittel.svg)

![Bananen im Besitz je Runde, Mittel](docs/balance/kerne-mittel.svg)

| Kartenklasse | R10 Leben / Bananen | R20 Leben / Bananen | R30 Leben / Bananen | R40 Leben / Bananen | R50 Leben / Bananen | R60 Leben / Bananen |
|---|---:|---:|---:|---:|---:|---:|
| Anfänger | 150 / 283 | 150 / 729 | 150 / 381 | 150 / 405 | 150 / 412 | 150 / 1.393 |
| Mittel | 150 / 286 | 149 / 563 | 99 / 163 | 99 / 623 | 99 / 421 | 99 / 1.404 |
| Fortgeschritten | 150 / 290 | 150 / 464 | 150 / 247 | 150 / 371 | 150 / 726 | 150 / 1.105 |
| Experte | 150 / 418 | 150 / 541 | 150 / 202 | 147 / 314 | 129 / 1.284 | 122 / 893 |

### Schwer

![Verbleibende Leben je Runde, Schwer](docs/balance/leben-schwer.svg)

![Bananen im Besitz je Runde, Schwer](docs/balance/kerne-schwer.svg)

| Kartenklasse | R10 Leben / Bananen | R20 Leben / Bananen | R30 Leben / Bananen | R40 Leben / Bananen | R50 Leben / Bananen | R60 Leben / Bananen | R70 Leben / Bananen | R80 Leben / Bananen |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Anfänger | 100 / 329 | 100 / 279 | 100 / 615 | 100 / 562 | 100 / 430 | 100 / 1.368 | 100 / 1.186 | 100 / 1.077 |
| Mittel | 100 / 322 | 98 / 315 | 87 / 634 | 87 / 485 | 87 / 564 | 72 / 988 | 72 / 901 | 65 / 1.298 |
| Fortgeschritten | 100 / 341 | 98 / 462 | 98 / 428 | 98 / 308 | 98 / 753 | 96 / 937 | 96 / 745 | 87 / 1.111 |
| Experte | 100 / 312 | 100 / 523 | 99 / 359 | 97 / 253 | 92 / 1.109 | 92 / 1.009 | 92 / 1.052 | 34 / 915 |

## Wo die Leben verloren gehen (Bot A)

Durchschnittlicher Lebensverlust je Partie in den Runden, in denen eine neue Art Luftschiff auftaucht, und in allen übrigen Runden zusammen.

- **Leicht:** R40 MOAB 0; übrige Runden zusammen 14.
- **Mittel:** R40 MOAB 1, R60 BFB 0; übrige Runden zusammen 19.
- **Schwer:** R40 MOAB 0, R60 BFB 0, R80 ZOMG 0; übrige Runden zusammen 28.

## Sanity-Tests

- **Einstiegstest** (650 Bananen, Mittel, zwei Wurfpfeilaffen für je 200 plus erstes Upgrade, danach kein Kauf): 20/20 Läufe auf den Anfängerkarten überstehen Runde 1–5 ohne Lebensverlust (525 von 650 Bananen ausgegeben). ✓
  Bot A übersteht Runde 1–5 auf Mittel in 100 % der Partien ohne Lebensverlust.
- **Wirtschaftstest** (Ziel bis Runde 60 auf Mittel etwa 40.000–60.000 Bananen): Bot A verdient bis Runde 60 im Median 54.484 Bananen (10–90 %: 54.484–54.484, 352 Partien, Startbananen eingerechnet). ✓
  Theoretisch verdienbar (jede Hülle jeder Runde zerstört, Startbananen eingerechnet): Anfänger (M01) 55.134, Mittel (M05) 55.134, Fortgeschritten (M08) 55.134, Experte (M17) 55.134.
- **Vollausbau 5/2** (Mittel): günstigster T01 250 für 8.875 Bananen, teuerster T06 520 für 40.935 Bananen (Vorgabe etwa 9.665–43.410).
- **Turm-Nutzung:** 24/27 Turmtypen bekommen in mindestens einer Bot-Strategie mindestens 0,5 % der Ausgaben (kaum genutzt: T09, T25, T28). ✗
- **Matrix-Test** (je mindestens 3 Turmtypen): energie 24, explosion 23, frost 24, hitze 25, stich 10, Camo 17. ✓

### Ausgabenanteil je Turmtyp

| Turm | Freigeschaltet ab Level | Bot A | Bot B | Bot C |
|---|---:|---:|---:|---:|
| T01 Wurfpfeilaffe | 1 | 36.9 % | 8.3 % | 10.7 % |
| T02 Reißnagelwerfer | 2 | 1.6 % | 5.7 % | 12.2 % |
| T03 Bumerangaffe | 5 | 0.6 % | 5.5 % | 10.9 % |
| T04 Biestzähmer | 45 | 5.1 % | 0.2 % | 0.7 % |
| T05 Affenpionier | 24 | 0.0 % | 0.0 % | 1.5 % |
| T06 Superaffe | 19 | 0.0 % | 1.2 % | 0.6 % |
| T07 Himmelswächter | 42 | 0.0 % | 2.0 % | 0.5 % |
| T08 Hubschrauberpilot | 11 | 0.0 % | 0.4 % | 1.6 % |
| T09 Ballonverschrotter | 48 | 0.0 % | 0.0 % | 0.2 % |
| T10 Affenfliegerass | 9 | 0.0 % | 0.2 % | 3.1 % |
| T11 Pfeilschussschütze | 36 | 0.0 % | 0.5 % | 0.7 % |
| T12 Nagelfabrik | 26 | 0.0 % | 0.3 % | 1.0 % |
| T13 Mörseraffe | 12 | 1.6 % | 3.6 % | 2.7 % |
| T14 Zaubereraffe | 15 | 0.0 % | 5.4 % | 2.2 % |
| T15 Eisaffe | 4 | 3.8 % | 5.5 % | 10.8 % |
| T16 Ninja-Affe | 16 | 0.0 % | 3.8 % | 2.2 % |
| T17 Alchemist | 17 | 0.1 % | 3.3 % | 1.8 % |
| T18 Klebstoffschütze | 6 | 13.6 % | 13.3 % | 8.0 % |
| T19 Scharfschützenaffe | 7 | 1.6 % | 13.8 % | 8.6 % |
| T20 Desperado | 33 | 4.1 % | 7.2 % | 0.9 % |
| T21 Bombenwerfer | 3 | 30.6 % | 11.9 % | 11.0 % |
| T22 Druide | 20 | 0.0 % | 3.8 % | 1.5 % |
| T23 Meeraffe | 39 | 0.2 % | 0.5 % | 1.0 % |
| T25 Affendorf | 23 | 0.2 % | 0.0 % | 0.4 % |
| T26 Freibeuteraffe | 8 | 0.0 % | 2.8 % | 3.5 % |
| T27 Affen-U-Boot | 10 | 0.0 % | 0.7 % | 1.7 % |
| T28 Bananenplantage | 22 | 0.0 % | 0.0 % | 0.0 % |

## Bewertung der Abweichungen

- **3 von 12 Zellen** liegen innerhalb von 15 Prozentpunkten am Ziel. Darüber: Leicht auf Fortgeschritten-Karten 100 % statt 75 %, Leicht auf Experte-Karten 100 % statt 55 %, Mittel auf Anfänger-Karten 100 % statt 75 %, Mittel auf Fortgeschritten-Karten 100 % statt 50 %, Mittel auf Experte-Karten 86 % statt 30 %, Schwer auf Anfänger-Karten 100 % statt 45 %, Schwer auf Mittel-Karten 67 % statt 35 %, Schwer auf Fortgeschritten-Karten 91 % statt 25 %, Schwer auf Experte-Karten 38 % statt 10 %.
- **Die Zielquoten stammen aus der Zeit der Rundenformel** und sind nur noch ein Vergleichswert. Die Runden sind jetzt fest wie in der Vorlage und auf jeder Karte gleich, deshalb wird nichts mehr je Karte nachgeregelt. Schwere Karten unterscheiden sich durch kurze und viele Wege, nicht mehr durch stärkere Ballons.
- **Die Karten einer Klasse sind unterschiedlich schwer** (Tabelle „Siegquote je Karte“). Bot A spielt eine Karte sehr gleichförmig und gewinnt sie fast immer oder fast nie. Größte Spannen: Mittel auf Mittel-Karten M05 0 % bis M07 100 %; Mittel auf Experte-Karten M17 44 % bis M20 100 %; Schwer auf Mittel-Karten M05 12 % bis M07 97 %; Schwer auf Experte-Karten M17 8 % bis M19 72 %. Auf Mittel gewinnt er so gut wie nie auf M05 (2 Wege). Einzelne Karten anzugleichen hieße, ihre Eigenheiten zu glätten; dafür gibt es bewusst kein Datenfeld je Karte. Die Regel-Box sagt vor jeder Partie, worauf es auf der Karte ankommt.
- **Die Bots stehen in 10 von 12 Zellen in der erwarteten Reihenfolge A ≥ B ≥ C.** Planvolles Spiel mit vielen Turmtypen lohnt sich also. Wer schwach spielt (Bot C), gewinnt über alle Karten: Leicht 70 %, Mittel 8 %, Schwer 1 %.

## Spielarten

Bot A mit dem Helden Ambra und Level der Karte + 15. In Klammern: niedrigste und höchste erreichte Runde. So wenige Partien zeigen nur, ob eine Spielart zu schaffen ist und welche grob schwerer sind.

| Schwierigkeit | Spielart | Runden | Anfängerkarten | Mittlere Karten |
|---|---|---:|---:|---:|
| Leicht | Nur Primär | 1–40 | 6 von 6 (R40–40) | 6 von 6 (R40–40) |
| Leicht | Luftablassen | 31–60 | 6 von 6 (R60–60) | 3 von 6 (R38–60) |
| Mittel | Nur Militär | 1–60 | 2 von 6 (R59–60) | 1 von 6 (R59–60) |
| Mittel | Aplatzolypse | 1–60 | 6 von 6 (R60–60) | 6 von 6 (R60–60) |
| Mittel | Rückwärts | 1–60 | 6 von 6 (R60–60) | 6 von 6 (R60–60) |
| Schwer | Nur Zauberer | 3–80 | 6 von 6 (R80–80) | 6 von 6 (R80–80) |
| Schwer | Doppel-HP-MOABs | 3–80 | 6 von 6 (R80–80) | 1 von 6 (R71–80) |
| Schwer | Halbe Bananen | 3–80 | 0 von 6 (R74–76) | 0 von 6 (R18–63) |
| Schwer | Alternative Ballonrunden | 3–80 | 0 von 6 (R30–30) | 0 von 6 (R27–30) |
| Schwer | Unplatzbar | 6–100 | 0 von 6 (R59–76) | 0 von 6 (R40–74) |
| Schwer | Schimpansen | 6–100 | 0 von 6 (R59–89) | 0 von 6 (R59–81) |

Alle Spielarten spielen dieselben festen Runden, „Alternative Ballonrunden“ und der Boss-Kampf haben ihre eigene Liste. Die Werte stehen in `data/spielarten.json`, die Gründe in DECISIONS.md. Neu messen: `npm run balance:arten`.

## Freies Spiel

Bot A mit Ambra gewinnt die Karte und spielt weiter, bis der Herzbaum fällt. Gezählt sind die Runden nach dem Sieg.

| Schwierigkeit | Karten | Siege | Runden danach |
|---|---|---:|---|
| Leicht | Anfänger | 4 von 4 | 49, 49, 54, 54 |
| Leicht | Mittel | 4 von 4 | 52, 52, 53, 53 |
| Mittel | Anfänger | 4 von 4 | 29, 29, 34, 34 |
| Mittel | Mittel | 4 von 4 | 17, 17, 26, 32 |
| Schwer | Anfänger | 3 von 4 | 10, 14, 14 |
| Schwer | Mittel | 1 von 4 | 9 |

Die Formel steht in `data/spielarten.json` (`freispiel`). Neu messen: `npm run balance:frei`.

## Koop-Tagesaufgabe

Jede Tagesregel auf vier Karten, gespielt von Bot A allein. Das zeigt, ob eine Regel zu schaffen ist; Partien zu zweit sind nicht gemessen.

| Regel | Siege | Niederlagen |
|---|---:|---|
| Zeppelinwetter | 4 von 4 | – |
| Dünnes Eis | 4 von 4 | – |
| Schwere Luftschiffe | 4 von 4 | – |
| Funken und Fanfaren | 4 von 4 | – |
| Dauerlauf | 4 von 4 | – |
| Schmale Kost | 4 von 4 | – |
| Frühe Vögel | 4 von 4 | – |
| Zauberwerkstatt | 4 von 4 | – |
| Fünf Herzen | 4 von 4 | – |
| Kein Zurück | 4 von 4 | – |
| Rückenwind | 4 von 4 | – |
| Handwerkertag | 4 von 4 | – |
| Bananenregen | 4 von 4 | – |
| Verkehrte Welt | 4 von 4 | – |

Neu messen: `npm run balance:tag`.

## Umstellung auf die neuen Ballons und festen Runden

- **Ballons, Luftschiffe und Bosse** (`enemies.json`) und **Runden** (`runden.json`) stammen aus der Vorlage: Leben, Tempo, Inhalt, Immunitäten und Zusammensetzung jeder Runde sind fest. Es gibt kein Rundenbudget, keinen Gefahrenwert und keinen Faktor je Karte mehr.
- **Bananen** (`balance.json` → `geldJeHuelle`, `rundenBonus`): eine Banane je Schicht, ab Runde 51 stufenweise weniger, dazu 100 + Rundennummer am Ende jeder Runde. Alle drei Schwierigkeiten zahlen gleich viel und beginnen mit 650 Bananen.
- **Turmwerte und Preise:** unverändert. Weil die Runden fest sind, wird auch an Tempo und Bananen nicht gedreht. Bot A gewinnt dadurch auf Fortgeschritten- und Experte-Karten öfter als mit der alten Formel.
- **Regrow** wächst je Ballon samt allem, was aus ihm entsteht, höchstens das Dreifache seiner Stärke nach. Ohne diese Grenze vermehrten sich Regrow-Regenbögen und -Keramiken in Runde 72 bis 76 endlos.
- **Rückstoß auf Luftschiffe** ist auf 60 % ihres eigenen Tempos begrenzt. BFB und ZOMG fliegen so langsam, dass ein schneller Turm mit Rückstoß sie sonst dauerhaft festgehalten hätte.
- **Bot A** kauft jetzt vor Blei-, Camo- und Luftschiff-Runden gezielt mehrere Türme, die dagegen wirken.
- **Regenwald-Terrassen auf Mittel** gewinnt Bot A trotzdem nie: Er hat dort in Runde 28 und 30 nur eine Kanone gegen sechs und neun Blei-Ballons auf zwei Wegen. Die Runden bleiben wie in der Vorlage, Spieler sehen das Blei vorher in der Rundenvorschau.
- **Alternative Ballonrunden** verliert der Bot in Runde 30 an neun getarnten Blei-Ballons: Er plant Erkennung und Schaden gegen Blei getrennt. Zu schaffen ist die Runde, sieben Türme lösen beides zusammen für 650 bis 1.750 Bananen (Mörseraffe, Scharfschützenaffe, Biestzähmer, Zaubereraffe, Eisaffe, Himmelswächter, Desperado).

## Frühere Anpassungen

Die beiden folgenden Abschnitte beschreiben ältere Stände mit den früheren Ballons und erzeugten Runden. Rundenbudget, Gefahrenwert, Wächter und Boss-Faktoren gibt es nicht mehr.

### Die 27 neuen Türme

- **Rundenbudget** (`balance.json`): 30 + 12·R + 0,85·R^1,95 → 20 + 7·R + 0,8·R^2,05. Die ersten 25 Runden sind leichter, ab Runde 35 kommen mehr Ballons. Die neuen Türme sind in den ersten beiden Stufen schwächer und ab Stufe 3 bis 4 viel stärker als die alten.
- **Bananen je Gefahrenpunkt:** 0,55 → 0,62. Damit bleibt das Geld der ersten Runden trotz weniger Ballons etwa gleich.
- **Schwer:** Startbananen 550 → 650, Budget ×1,15 → ×1,20, Bananen ×0,95 → ×0,88.
- **Budgetfaktor der Karten:** Anfänger 0,80 → 1,15, Mittel 0,80 → 0,90, Fortgeschritten 2,20 → 2,00, Experte 2,60 → 2,20; er wächst jetzt über 50 statt 20 Runden an.
- **Boss-Faktor der Karten:** Anfänger 1,0 → 2,2, Mittel 0,9 → 1,1, Fortgeschritten 3,6 → 4,5, Experte 4,75 → 3,9.
- **Türme:** Wurfpfeilaffe Pfad A ×1,15 und Pfad C ×1,20 teurer; Klebstoffschütze Pfad A ×1,25 teurer und in Stufe 4 und 5 schwächer. Beide waren in jeder Partie die beste Wahl.
- **Bot A spielt besser als früher:** Er sieht beim Bauen, was ein Turm später kann, plant nur, was in etwa acht Runden bezahlbar ist, und baut sofort nach, wenn Ballons durchkommen. Helden, Startgeschenke und Turm-XP nutzt er nicht.

### Phase 10 (alte Türme)

- **Wächter- und Boss-Hüllen** (`enemies.json`): W1 120 → 38, W2 700 → 170, W3 3.200 → 1.700, W4 11.000 → 4.500, B1 900 → 100, B2 3.000 → 600, B3 9.000 → 3.400, B4 25.000 → 9.000. Das sind die Werte auf Anfänger- und Mittelkarten; mit den Prompt-Werten verlor Bot A dort fast jede Partie am ersten Boss.
- **Boss-Faktor je Kartenschwierigkeit** (neu, `modes.json` → `bossHpFaktor`): Anfänger ×1, Mittel ×0,9, Fortgeschritten ×3,6, Experte ×4,75. Auf den schweren Karten liegen Wächter und Bosse damit wieder in der Größenordnung des Prompts (B3 auf Fortgeschritten 12.240, auf Experte 16.150; B4 32.400 bzw. 42.750).
- **Pflege des Herzbaum-Pflegers stapelt nicht mehr** (Regelkorrektur): Leben und Schild am Rundenende kommen vom stärksten T24, wie es für alle Buffs gleichen Turmtyps schon galt. Vorher heilten mehrere voll ausgebaute Pfleger jeden Boss-Durchbruch sofort weg, und Bot A gewann zwei der vier Expertenkarten mit jedem Boss-Faktor (auch ×16).
- **B1 „Der Walzenkönig“:** die zweite Phase beginnt bei 85 % statt 70 % der Hülle. Die erste Phase ist gegen Stich und Wucht immun, und genau das sind die Schadensarten der ersten Türme.
- **Budgetfaktor der Kartenschwierigkeit:** Anfänger 0,90 → 0,80, Mittel 1,00 → 0,80, Fortgeschritten 1,10 → 2,20, Experte 1,25 → 2,60.
- **Anlauf der Kartenschwierigkeit** (neu, `balance.json` → `budget.schwierigkeitAnlauf` = 20): der Kartenfaktor steigt von ×1 in Runde 0 linear bis Runde 20 auf seinen vollen Wert. Sonst stirbt ein Expertenspieler mit 550 Startkernen in Runde 2.
- **Modi:** Leicht Budget ×0,80 → ×1,00 (bleibt durch 200 Leben, ×0,85 Turmkosten und ×1,1 Kerne klar leichter); Schwer Turmkosten ×1,10 → ×1,05 und Kerne ×0,90 → ×0,95 (Budget ×1,15 bleibt).
- **Bewegungssperre** (neu, `balance.json` → `bewegungsSperre`): nach einem Rückstoß ist ein Ballon 0,25 s gesperrt (Wächter/Bosse 1 s), ein neuer Rückwärtslauf frühestens 2 s (3 s) nach dem letzten. Vorher hielt ein schneller Kettenpeitscher mit Schwungrad (T03 A4) jeden Boss dauerhaft fest.
- Unverändert: Kerne je GP (0,55), TierFaktoren und Preise, alle Turmwerte.

Begründungen stehen in DECISIONS.md. Neu erzeugen: `npm run balance` (alle Zellen) oder `npm run balance -- --report-only`.

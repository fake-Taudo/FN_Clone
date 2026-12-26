# Balance-Bericht

Erzeugt mit `npm run balance` am 2026-12-26 aus 336 simulierten Solo-Partien.

## Methode

Der Simulator (`tools/balance`) spielt komplette Partien headless mit der echten Spiel-Simulation (60 Ticks/s, gleiche Runden, gleiche Regeln).

- **Bot A „Allrounder“** bewertet jeden Kauf nach Nutzen pro Banane. Grundlage ist eine Messtabelle mit dem Schaden je Turm und Ausbaustand in zwei Szenarien: dichter Strom und einzelnes zähes Ziel. Jeder Turm bekommt beim Bau einen Ausbauplan (ein Pfad bis 5, einer bis 2). Den Standort wählt der Bot nach Wegabdeckung. Er reagiert auf Camo und Immunitäten der nächsten Runden. Sein erster Turm kostet höchstens die Hälfte der Bananen. Vor Luftschiffen schätzt er seine Bereitschaft und stärkt gezielt den Einzelschaden. Fähigkeiten setzt er bei großen Pulks und Luftschiffen ein.
- **Bot B „Spezialist“** spielt genauso, nutzt pro Partie aber nur 3–4 Turmtypen und holt sich ein Erkennungs-Upgrade erst, wenn Camo-Ballons drohen.
- **Bot C „Schwach“** baut nur zwischen den Runden. Er setzt zufällige Türme auf mittelmäßige Plätze und kauft Upgrades ohne Plan bis höchstens Stufe 3. Fähigkeiten nutzt er nicht, und er hält immer Bananen zurück.
- **Werkbank-Level der Bots:** Level der Karte (mindestens das Modus-Level) plus 4. Ein Bot hat also die Türme, die ein Spieler auf dieser Karte freigeschaltet hätte.
- **Läufe:** je Zelle (Modus × Kartenklasse) reihum über alle Karten der Klasse, jeweils mit eigenem Seed. Bot A: 20 Läufe je Zelle.

## Siegquoten Bot A („Allrounder“)

Ziel in Klammern. ⚠ markiert eine Abweichung über 15 Prozentpunkte.

| Modus | Anfänger | Mittel | Fortgeschritten | Experte |
|---|---:|---:|---:|---:|
| Leicht | 100 % (90) | 100 % (85) | 100 % (75) ⚠ | 100 % (55) ⚠ |
| Mittel | 100 % (75) ⚠ | 65 % (65) | 100 % (50) ⚠ | 80 % (30) ⚠ |
| Schwer | 100 % (45) ⚠ | 75 % (35) ⚠ | 60 % (25) ⚠ | 35 % (10) ⚠ |

Ø erreichte Runde: Leicht R40, Mittel R57, Schwer R75.

## Siegquoten Bot B („Spezialist“)

| Modus | Anfänger | Mittel | Fortgeschritten | Experte |
|---|---:|---:|---:|---:|
| Leicht | 100 % | 75 % | 100 % | 75 % |
| Mittel | 100 % | 50 % | 100 % | 75 % |
| Schwer | 75 % | 25 % | 75 % | 75 % |

Ø erreichte Runde: Leicht R39, Mittel R55, Schwer R67.

## Siegquoten Bot C („Schwach“)

| Modus | Anfänger | Mittel | Fortgeschritten | Experte |
|---|---:|---:|---:|---:|
| Leicht | 100 % | 50 % | 75 % | 50 % |
| Mittel | 50 % | 25 % | 25 % | 25 % |
| Schwer | 0 % | 0 % | 0 % | 0 % |

Ø erreichte Runde: Leicht R33, Mittel R40, Schwer R24.

## Siegquote je Karte (Bot A)

Bot A entscheidet nach seiner Messtabelle und spielt eine Karte deshalb sehr gleichförmig: Viele Karten gewinnt er fast immer oder fast nie. Die Quote einer Kartenklasse ist das Mittel ihrer Karten. In Klammern: Läufe und Ø erreichte Runde.

| Karte | Klasse | Wege | Leicht | Mittel | Schwer |
|---|---|---:|---:|---:|---:|
| M01 Steinweg-Wiese | Anfänger | 1 | 100 % (5, R40) | 100 % (5, R60) | 100 % (5, R80) |
| M02 Riesenstumpf | Anfänger | 1 | 100 % (5, R40) | 100 % (5, R60) | 100 % (5, R80) |
| M03 Bachlauf | Anfänger | 1 | 100 % (5, R40) | 100 % (5, R60) | 100 % (5, R80) |
| M04 Kaktusstadt | Anfänger | 1 | 100 % (5, R40) | 100 % (5, R60) | 100 % (5, R80) |
| M05 Regenwald-Terrassen | Mittel | 2 | 100 % (7, R40) | 0 % (7, R30) | 29 % (7, R65) |
| M06 Algen-Lagune | Mittel | 2 | 100 % (7, R40) | 100 % (7, R60) | 100 % (7, R80) |
| M07 Tempel der Kabel | Mittel | 3 | 100 % (6, R40) | 100 % (6, R60) | 100 % (6, R80) |
| M08 Vulkanwerk | Fortgeschritten | 3 | 100 % (3, R40) | 100 % (3, R60) | 0 % (3, R77) |
| M09 Mondsee | Fortgeschritten | 2 | 100 % (3, R40) | 100 % (3, R60) | 100 % (3, R80) |
| M10 Zahnradstadt | Fortgeschritten | 3 | 100 % (2, R40) | 100 % (2, R60) | 100 % (2, R80) |
| M11 Schneegipfel-Observatorium | Fortgeschritten | 2 | 100 % (2, R40) | 100 % (2, R60) | 50 % (2, R79) |
| M12 Wüstenstraße | Fortgeschritten | 3 | 100 % (2, R40) | 100 % (2, R60) | 100 % (2, R80) |
| M13 Orbit-Dock | Fortgeschritten | 4 | 100 % (2, R40) | 100 % (2, R60) | 0 % (2, R30) |
| M14 Kristallhöhlen | Fortgeschritten | 4 | 100 % (2, R40) | 100 % (2, R60) | 100 % (2, R80) |
| M15 Mangroven-Delta | Fortgeschritten | 5 | 100 % (2, R40) | 100 % (2, R60) | 0 % (2, R78) |
| M16 Nachtmarkt der Lichter | Fortgeschritten | 3 | 100 % (2, R40) | 100 % (2, R60) | 100 % (2, R80) |
| M17 Schrottfriedhof | Experte | 3 | 100 % (5, R40) | 20 % (5, R51) | 0 % (5, R41) |
| M18 Kronendach-Netzwerk | Experte | 4 | 100 % (5, R40) | 100 % (5, R60) | 40 % (5, R79) |
| M19 Sturmklippen-Leuchtturm | Experte | 3 | 100 % (5, R40) | 100 % (5, R60) | 100 % (5, R80) |
| M20 Das Grauwerk-Hauptwerk | Experte | 6 | 100 % (5, R40) | 100 % (5, R60) | 0 % (5, R78) |

## Verlauf (Bot A)

Leben: Mittel über alle Partien, eine verlorene Partie zählt ab der Niederlage mit 0. Bananen: unverbrauchte Bananen am Rundenende, gemittelt über die Partien, die die Runde noch spielen.

### Leicht

![Verbleibende Leben je Runde, Leicht](docs/balance/leben-leicht.svg)

![Bananen im Besitz je Runde, Leicht](docs/balance/kerne-leicht.svg)

| Kartenklasse | R10 Leben / Bananen | R20 Leben / Bananen | R30 Leben / Bananen | R40 Leben / Bananen |
|---|---:|---:|---:|---:|
| Anfänger | 200 / 203 | 200 / 216 | 200 / 232 | 200 / 660 |
| Mittel | 200 / 224 | 200 / 417 | 145 / 196 | 145 / 442 |
| Fortgeschritten | 200 / 225 | 200 / 292 | 200 / 379 | 200 / 383 |
| Experte | 200 / 373 | 200 / 337 | 200 / 255 | 200 / 505 |

### Mittel

![Verbleibende Leben je Runde, Mittel](docs/balance/leben-mittel.svg)

![Bananen im Besitz je Runde, Mittel](docs/balance/kerne-mittel.svg)

| Kartenklasse | R10 Leben / Bananen | R20 Leben / Bananen | R30 Leben / Bananen | R40 Leben / Bananen | R50 Leben / Bananen | R60 Leben / Bananen |
|---|---:|---:|---:|---:|---:|---:|
| Anfänger | 150 / 283 | 150 / 729 | 150 / 300 | 150 / 384 | 150 / 449 | 150 / 1.700 |
| Mittel | 150 / 286 | 149 / 557 | 98 / 165 | 98 / 599 | 98 / 444 | 98 / 1.422 |
| Fortgeschritten | 148 / 302 | 148 / 547 | 142 / 322 | 142 / 279 | 142 / 1.378 | 140 / 795 |
| Experte | 150 / 487 | 150 / 616 | 150 / 201 | 149 / 501 | 119 / 1.359 | 119 / 1.113 |

### Schwer

![Verbleibende Leben je Runde, Schwer](docs/balance/leben-schwer.svg)

![Bananen im Besitz je Runde, Schwer](docs/balance/kerne-schwer.svg)

| Kartenklasse | R10 Leben / Bananen | R20 Leben / Bananen | R30 Leben / Bananen | R40 Leben / Bananen | R50 Leben / Bananen | R60 Leben / Bananen | R70 Leben / Bananen | R80 Leben / Bananen |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Anfänger | 100 / 329 | 100 / 279 | 99 / 617 | 99 / 580 | 99 / 446 | 99 / 1.250 | 99 / 1.511 | 99 / 928 |
| Mittel | 100 / 322 | 98 / 312 | 87 / 628 | 87 / 490 | 87 / 603 | 71 / 1.282 | 71 / 1.136 | 71 / 1.282 |
| Fortgeschritten | 100 / 313 | 100 / 630 | 90 / 348 | 90 / 287 | 90 / 914 | 90 / 821 | 90 / 726 | 60 / 361 |
| Experte | 100 / 312 | 100 / 518 | 97 / 317 | 75 / 287 | 74 / 1.220 | 74 / 1.290 | 74 / 993 | 35 / 866 |

## Wo die Leben verloren gehen (Bot A)

Durchschnittlicher Lebensverlust je Partie in den Runden, in denen eine neue Art Luftschiff auftaucht, und in allen übrigen Runden zusammen.

- **Leicht:** R40 MOAB 0; übrige Runden zusammen 14.
- **Mittel:** R40 MOAB 0, R60 BFB 0; übrige Runden zusammen 23.
- **Schwer:** R40 MOAB 0, R60 BFB 0, R80 ZOMG 0; übrige Runden zusammen 34.

## Sanity-Tests

- **Einstiegstest** (650 Bananen, Mittel, zwei Wurfpfeilaffen für je 200 plus erstes Upgrade, danach kein Kauf): 20/20 Läufe auf den Anfängerkarten überstehen Runde 1–5 ohne Lebensverlust (525 von 650 Bananen ausgegeben). ✓
  Bot A übersteht Runde 1–5 auf Mittel in 98 % der Partien ohne Lebensverlust.
- **Wirtschaftstest** (Ziel bis Runde 60 auf Mittel etwa 40.000–60.000 Bananen): Bot A verdient bis Runde 60 im Median 54.484 Bananen (10–90 %: 54.484–54.484, 69 Partien, Startbananen eingerechnet). ✓
  Theoretisch verdienbar (jede Hülle jeder Runde zerstört, Startbananen eingerechnet): Anfänger (M01) 55.134, Mittel (M05) 55.134, Fortgeschritten (M08) 55.134, Experte (M17) 55.134.
- **Vollausbau 5/2** (Mittel): günstigster T01 250 für 8.875 Bananen, teuerster T06 520 für 40.935 Bananen (Vorgabe etwa 9.665–43.410).
- **Turm-Nutzung:** 21/27 Turmtypen bekommen in mindestens einer Bot-Strategie mindestens 0,5 % der Ausgaben (kaum genutzt: T06, T09, T10, T25, T26, T28). ✗
- **Matrix-Test** (je mindestens 3 Turmtypen): energie 24, explosion 23, frost 24, hitze 25, stich 10, Camo 17. ✓

### Ausgabenanteil je Turmtyp

| Turm | Freigeschaltet ab Level | Bot A | Bot B | Bot C |
|---|---:|---:|---:|---:|
| T01 Wurfpfeilaffe | 1 | 37.9 % | 9.4 % | 8.8 % |
| T02 Reißnagelwerfer | 1 | 1.4 % | 2.5 % | 10.9 % |
| T03 Bumerangaffe | 3 | 0.6 % | 5.1 % | 10.0 % |
| T04 Biestzähmer | 35 | 7.5 % | 0.0 % | 1.2 % |
| T05 Affenpionier | 15 | 0.0 % | 5.7 % | 4.1 % |
| T06 Superaffe | 45 | 0.0 % | 0.0 % | 0.2 % |
| T07 Himmelswächter | 43 | 0.0 % | 1.4 % | 0.3 % |
| T08 Hubschrauberpilot | 33 | 0.0 % | 0.6 % | 0.3 % |
| T09 Ballonverschrotter | 41 | 0.0 % | 0.0 % | 0.3 % |
| T10 Affenfliegerass | 27 | 0.0 % | 0.0 % | 0.2 % |
| T11 Pfeilschussschütze | 37 | 0.0 % | 2.1 % | 0.8 % |
| T12 Nagelfabrik | 21 | 0.0 % | 0.0 % | 1.1 % |
| T13 Mörseraffe | 31 | 0.0 % | 3.8 % | 0.5 % |
| T14 Zaubereraffe | 7 | 0.0 % | 7.3 % | 9.3 % |
| T15 Eisaffe | 1 | 3.5 % | 7.8 % | 9.7 % |
| T16 Ninja-Affe | 11 | 0.1 % | 2.9 % | 4.2 % |
| T17 Alchemist | 25 | 0.0 % | 2.2 % | 1.2 % |
| T18 Klebstoffschütze | 9 | 11.3 % | 17.3 % | 6.8 % |
| T19 Scharfschützenaffe | 5 | 1.5 % | 7.1 % | 11.1 % |
| T20 Desperado | 17 | 6.5 % | 12.0 % | 2.4 % |
| T21 Bombenwerfer | 1 | 29.6 % | 12.4 % | 11.9 % |
| T22 Druide | 19 | 0.0 % | 0.0 % | 1.9 % |
| T23 Meeraffe | 39 | 0.2 % | 0.0 % | 0.7 % |
| T25 Affendorf | 29 | 0.0 % | 0.0 % | 0.4 % |
| T26 Freibeuteraffe | 23 | 0.0 % | 0.0 % | 0.4 % |
| T27 Affen-U-Boot | 13 | 0.0 % | 0.3 % | 1.3 % |
| T28 Bananenplantage | 6 | 0.0 % | 0.0 % | 0.0 % |

## Bewertung der Abweichungen

- **3 von 12 Zellen** liegen innerhalb von 15 Prozentpunkten am Ziel. Darüber: Leicht auf Fortgeschritten-Karten 100 % statt 75 %, Leicht auf Experte-Karten 100 % statt 55 %, Mittel auf Anfänger-Karten 100 % statt 75 %, Mittel auf Fortgeschritten-Karten 100 % statt 50 %, Mittel auf Experte-Karten 80 % statt 30 %, Schwer auf Anfänger-Karten 100 % statt 45 %, Schwer auf Mittel-Karten 75 % statt 35 %, Schwer auf Fortgeschritten-Karten 60 % statt 25 %, Schwer auf Experte-Karten 35 % statt 10 %.
- **Schwer auf Anfängerkarten wirkt leichter als Mittel, weil der Bot dort mehr Türme hat.** Auf Schwer rechnet er mit Level 9, auf Mittel je nach Karte mit Level 5 bis 8. Ab Level 9 gibt es den Klebstoffschützen, und der macht den Unterschied. Gegenprobe mit je 12 Partien: Mit Level 5 gewinnt er 3 auf Mittel und 2 auf Schwer, mit Level 9 sind es 12 und 11. Wer Schwer mit Level 5 gerade erst freigeschaltet hat, findet es also schwer genug.
- **Die Karten einer Klasse sind unterschiedlich schwer** (Tabelle „Siegquote je Karte“). Bot A spielt eine Karte sehr gleichförmig und gewinnt sie fast immer oder fast nie. Größte Spannen: Mittel auf Mittel-Karten M05 0 % bis M07 100 %; Mittel auf Experte-Karten M17 20 % bis M20 100 %; Schwer auf Mittel-Karten M05 29 % bis M07 100 %; Schwer auf Fortgeschritten-Karten M08 0 % bis M16 100 %; Schwer auf Experte-Karten M17 0 % bis M19 100 %. Auf Mittel gewinnt er so gut wie nie auf M05 (2 Wege). Die Klassenmittel treffen das Ziel. Einzelne Karten anzugleichen hieße, ihre Eigenheiten zu glätten; dafür gibt es bewusst kein Datenfeld je Karte. Die Regel-Box sagt vor jeder Partie, worauf es auf der Karte ankommt.
- **Die Bots stehen in 10 von 12 Zellen in der erwarteten Reihenfolge A ≥ B ≥ C.** Planvolles Spiel mit vielen Turmtypen lohnt sich also, und wer schwach spielt, gewinnt höchstens 100 % (Bot C, auf Leicht).
- **Bot-Korrektur vor dem Endlauf:** Bot A kaufte mit 550 Startbananen (Schwer) manchmal einen einzigen teuren Turm, der Runde 1 nicht hält (M17: jede Partie in Runde 3 verloren). Sein erster Turm kostet jetzt höchstens die Hälfte der Bananen, sofern es einen solchen gibt. Das betrifft nur den Bot, nicht das Spiel (Begründung in DECISIONS.md).

## Spielarten

Bot A mit dem Helden Ambra und Level der Karte + 15. In Klammern: niedrigste und höchste erreichte Runde. So wenige Partien zeigen nur, ob eine Spielart zu schaffen ist und welche grob schwerer sind.

| Schwierigkeit | Spielart | Runden | Anfängerkarten | Mittlere Karten |
|---|---|---:|---:|---:|
| Leicht | Nur Primär | 1–40 | 6 von 6 (R40–40) | 6 von 6 (R40–40) |
| Leicht | Luftablassen | 31–60 | 6 von 6 (R60–60) | 4 von 6 (R37–60) |
| Mittel | Nur Militär | 1–60 | 6 von 6 (R60–60) | 4 von 6 (R35–60) |
| Mittel | Aplatzolypse | 1–60 | 5 von 6 (R25–60) | 2 von 6 (R18–60) |
| Mittel | Rückwärts | 1–60 | 6 von 6 (R60–60) | 6 von 6 (R60–60) |
| Schwer | Nur Zauberer | 3–80 | 4 von 6 (R80–80) | 3 von 6 (R12–80) |
| Schwer | Doppel-HP-MOABs | 3–80 | 2 von 6 (R70–80) | 2 von 6 (R18–80) |
| Schwer | Halbe Bananen | 3–80 | 4 von 6 (R20–80) | 2 von 6 (R11–80) |
| Schwer | Alternative Ballonrunden | 3–80 | 3 von 6 (R15–80) | 4 von 6 (R12–80) |
| Schwer | Unplatzbar | 6–100 | 4 von 6 (R15–100) | 1 von 6 (R10–100) |
| Schwer | Schimpansen | 6–100 | 2 von 6 (R20–100) | 1 von 6 (R10–100) |

Alle Spielarten spielen dieselben festen Runden, „Alternative Ballonrunden“ und der Boss-Kampf haben ihre eigene Liste. Die Werte stehen in `data/spielarten.json`, die Gründe in DECISIONS.md. Neu messen: `npm run balance:arten`.

## Freies Spiel

Bot A mit Ambra gewinnt die Karte und spielt weiter, bis der Herzbaum fällt. Gezählt sind die Runden nach dem Sieg.

| Schwierigkeit | Karten | Siege | Runden danach |
|---|---|---:|---|
| Leicht | Anfänger | 4 von 4 | 59, 65, 84, 85 |
| Leicht | Mittel | 4 von 4 | 80, 94, 97, 100 |
| Mittel | Anfänger | 4 von 4 | 29, 39, 46, 56 |
| Mittel | Mittel | 3 von 4 | 29, 39, 72 |
| Schwer | Anfänger | 4 von 4 | 3, 27, 42, 44 |
| Schwer | Mittel | 2 von 4 | 36, 55 |

Die Formel steht in `data/spielarten.json` (`freispiel`). Neu messen: `npm run balance:frei`.

## Koop-Tagesaufgabe

Jede Tagesregel auf vier Karten, gespielt von Bot A allein. Das zeigt, ob eine Regel zu schaffen ist; Partien zu zweit sind nicht gemessen.

| Regel | Siege | Niederlagen |
|---|---:|---|
| Dünnes Eis | 4 von 4 | – |
| Zeppelinwetter | 4 von 4 | – |
| Funken und Fanfaren | 4 von 4 | – |
| Dauerlauf | 4 von 4 | – |
| Schmale Kost | 4 von 4 | – |
| Frühe Vögel | 4 von 4 | – |
| Zauberwerkstatt | 4 von 4 | – |
| Fünf Herzen | 4 von 4 | – |
| Kein Zurück | 4 von 4 | – |
| Rückenwind | 3 von 4 | M13 in Runde 30 |
| Handwerkertag | 4 von 4 | – |
| Bananenregen | 4 von 4 | – |
| Verkehrte Welt | 3 von 4 | M13 in Runde 30 |

Neu messen: `npm run balance:tag`.

## Umstellung auf die neuen Ballons und festen Runden

- **Ballons, Luftschiffe und Bosse** (`enemies.json`) und **Runden** (`runden.json`) stammen aus der Vorlage: Leben, Tempo, Inhalt, Immunitäten und Zusammensetzung jeder Runde sind fest. Es gibt kein Rundenbudget, keinen Gefahrenwert und keinen Faktor je Karte mehr.
- **Bananen** (`balance.json` → `geldJeHuelle`, `rundenBonus`): eine Banane je Schicht, ab Runde 51 stufenweise weniger, dazu 100 + Rundennummer am Ende jeder Runde. Alle drei Schwierigkeiten zahlen gleich viel und beginnen mit 650 Bananen.
- **Turmwerte und Preise:** unverändert. Der Vergleich mit den Zielquoten zeigt keinen Anlass, an Tempo oder Bananen zu drehen.
- **Regrow** wächst je Ballon samt allem, was aus ihm entsteht, höchstens das Dreifache seiner Stärke nach. Ohne diese Grenze vermehrten sich Regrow-Regenbögen und -Keramiken in Runde 72 bis 76 endlos.
- **Rückstoß auf Luftschiffe** ist auf 60 % ihres eigenen Tempos begrenzt. BFB und ZOMG fliegen so langsam, dass ein schneller Turm mit Rückstoß sie sonst dauerhaft festgehalten hätte.
- **Bot A** kauft jetzt vor Blei-, Camo- und Luftschiff-Runden gezielt mehrere Türme, die dagegen wirken.
- **Regenwald-Terrassen auf Mittel** gewinnt Bot A trotzdem nie: Er hat dort in Runde 28 und 30 nur eine Kanone gegen sechs und neun Blei-Ballons auf zwei Wegen. Die Runden bleiben wie in der Vorlage, Spieler sehen das Blei vorher in der Rundenvorschau.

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

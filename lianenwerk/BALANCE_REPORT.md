# Balance-Bericht

Erzeugt mit `npm run balance` am 2026-12-25 aus 528 simulierten Solo-Partien.

## Methode

Der Simulator (`tools/balance`) spielt komplette Partien headless mit der echten Spiel-Simulation (60 Ticks/s, gleiche Wellen, gleiche Regeln).

- **Bot A „Allrounder“** bewertet jeden Kauf nach Nutzen pro Banane. Grundlage ist eine Messtabelle mit dem Schaden je Turm und Ausbaustand in zwei Szenarien: dichter Strom und einzelnes zähes Ziel. Jeder Turm bekommt beim Bau einen Ausbauplan (ein Pfad bis 5, einer bis 2). Den Standort wählt der Bot nach Wegabdeckung. Er reagiert auf Tarnung, Flieger und Immunitäten der nächsten Runden. Sein erster Turm kostet höchstens die Hälfte der Bananen. Vor Wächtern und Bossen schätzt er seine Bereitschaft Phase für Phase und stärkt gezielt den Einzelschaden. Fähigkeiten setzt er bei großen Pulks und Bossen ein.
- **Bot B „Spezialist“** spielt genauso, nutzt pro Partie aber nur 3–4 Turmtypen (mindestens einer gegen Flieger) und holt sich Radar oder ein Erkennungs-Upgrade erst, wenn Tarnung droht.
- **Bot C „Schwach“** baut nur zwischen den Runden. Er setzt zufällige Türme auf mittelmäßige Plätze und kauft Upgrades ohne Plan bis höchstens Stufe 3. Fähigkeiten nutzt er nicht, und er hält immer Bananen zurück.
- **Werkbank-Level der Bots:** Level der Karte (mindestens das Modus-Level) plus 4. Ein Bot hat also die Türme, die ein Spieler auf dieser Karte freigeschaltet hätte.
- **Läufe:** je Zelle (Modus × Kartenklasse) reihum über alle Karten der Klasse, jeweils mit eigenem Seed. Bot A: 20 Läufe je Zelle.

## Siegquoten Bot A („Allrounder“)

Ziel in Klammern. ⚠ markiert eine Abweichung über 15 Prozentpunkte.

| Modus | Anfänger | Mittel | Fortgeschritten | Experte |
|---|---:|---:|---:|---:|
| Leicht | 95 % (90) | 75 % (85) | 95 % (75) ⚠ | 85 % (55) ⚠ |
| Mittel | 55 % (75) ⚠ | 65 % (65) | 60 % (50) | 40 % (30) |
| Schwer | 100 % (45) ⚠ | 30 % (35) | 10 % (25) | 5 % (10) |

Ø erreichte Runde: Leicht R38, Mittel R50, Schwer R45.

## Siegquoten Bot B („Spezialist“)

| Modus | Anfänger | Mittel | Fortgeschritten | Experte |
|---|---:|---:|---:|---:|
| Leicht | 100 % | 67 % | 58 % | 75 % |
| Mittel | 33 % | 8 % | 8 % | 8 % |
| Schwer | 17 % | 0 % | 0 % | 0 % |

Ø erreichte Runde: Leicht R36, Mittel R35, Schwer R21.

## Siegquoten Bot C („Schwach“)

| Modus | Anfänger | Mittel | Fortgeschritten | Experte |
|---|---:|---:|---:|---:|
| Leicht | 67 % | 25 % | 0 % | 0 % |
| Mittel | 8 % | 0 % | 0 % | 0 % |
| Schwer | 0 % | 0 % | 0 % | 0 % |

Ø erreichte Runde: Leicht R20, Mittel R14, Schwer R9.

## Siegquote je Karte (Bot A)

Bot A entscheidet nach seiner Messtabelle und spielt eine Karte deshalb sehr gleichförmig: Viele Karten gewinnt er fast immer oder fast nie. Die Quote einer Kartenklasse ist das Mittel ihrer Karten. In Klammern: Läufe und Ø erreichte Runde.

| Karte | Klasse | Wege | Leicht | Mittel | Schwer |
|---|---|---:|---:|---:|---:|
| M01 Steinweg-Wiese | Anfänger | 1 | 80 % (5, R39) | 40 % (5, R48) | 100 % (5, R80) |
| M02 Riesenstumpf | Anfänger | 1 | 100 % (5, R40) | 20 % (5, R59) | 100 % (5, R80) |
| M03 Bachlauf | Anfänger | 1 | 100 % (5, R40) | 60 % (5, R60) | 100 % (5, R80) |
| M04 Kaktusstadt | Anfänger | 1 | 100 % (5, R40) | 100 % (5, R60) | 100 % (5, R80) |
| M05 Regenwald-Terrassen | Mittel | 2 | 29 % (7, R31) | 0 % (7, R28) | 0 % (7, R18) |
| M06 Algen-Lagune | Mittel | 2 | 100 % (7, R40) | 100 % (7, R60) | 57 % (7, R73) |
| M07 Tempel der Kabel | Mittel | 3 | 100 % (6, R40) | 100 % (6, R60) | 33 % (6, R65) |
| M08 Vulkanwerk | Fortgeschritten | 3 | 100 % (3, R40) | 100 % (3, R60) | 0 % (3, R23) |
| M09 Mondsee | Fortgeschritten | 2 | 100 % (3, R40) | 100 % (3, R60) | 0 % (3, R20) |
| M10 Zahnradstadt | Fortgeschritten | 3 | 100 % (2, R40) | 100 % (2, R60) | 0 % (2, R30) |
| M11 Schneegipfel-Observatorium | Fortgeschritten | 2 | 100 % (2, R40) | 0 % (2, R25) | 0 % (2, R18) |
| M12 Wüstenstraße | Fortgeschritten | 3 | 100 % (2, R40) | 100 % (2, R60) | 50 % (2, R50) |
| M13 Orbit-Dock | Fortgeschritten | 4 | 100 % (2, R40) | 0 % (2, R25) | 0 % (2, R14) |
| M14 Kristallhöhlen | Fortgeschritten | 4 | 100 % (2, R40) | 0 % (2, R30) | 0 % (2, R12) |
| M15 Mangroven-Delta | Fortgeschritten | 5 | 50 % (2, R35) | 0 % (2, R20) | 0 % (2, R30) |
| M16 Nachtmarkt der Lichter | Fortgeschritten | 3 | 100 % (2, R40) | 100 % (2, R60) | 50 % (2, R55) |
| M17 Schrottfriedhof | Experte | 3 | 40 % (5, R27) | 20 % (5, R35) | 0 % (5, R11) |
| M18 Kronendach-Netzwerk | Experte | 4 | 100 % (5, R40) | 0 % (5, R52) | 20 % (5, R38) |
| M19 Sturmklippen-Leuchtturm | Experte | 3 | 100 % (5, R40) | 100 % (5, R60) | 0 % (5, R20) |
| M20 Das Grauwerk-Hauptwerk | Experte | 6 | 100 % (5, R40) | 40 % (5, R48) | 0 % (5, R23) |

## Verlauf (Bot A)

Leben: Mittel über alle Partien, eine verlorene Partie zählt ab der Niederlage mit 0. Bananen: unverbrauchte Bananen am Rundenende, gemittelt über die Partien, die die Runde noch spielen.

### Leicht

![Verbleibende Leben je Runde, Leicht](docs/balance/leben-leicht.svg)

![Bananen im Besitz je Runde, Leicht](docs/balance/kerne-leicht.svg)

| Kartenklasse | R10 Leben / Bananen | R20 Leben / Bananen | R30 Leben / Bananen | R40 Leben / Bananen |
|---|---:|---:|---:|---:|
| Anfänger | 200 / 61 | 179 / 148 | 170 / 329 | 163 / 892 |
| Mittel | 189 / 71 | 159 / 137 | 138 / 375 | 138 / 1.143 |
| Fortgeschritten | 170 / 85 | 131 / 138 | 119 / 853 | 116 / 874 |
| Experte | 163 / 52 | 102 / 245 | 90 / 495 | 87 / 690 |

### Mittel

![Verbleibende Leben je Runde, Mittel](docs/balance/leben-mittel.svg)

![Bananen im Besitz je Runde, Mittel](docs/balance/kerne-mittel.svg)

| Kartenklasse | R10 Leben / Bananen | R20 Leben / Bananen | R30 Leben / Bananen | R40 Leben / Bananen | R50 Leben / Bananen | R60 Leben / Bananen |
|---|---:|---:|---:|---:|---:|---:|
| Anfänger | 141 / 68 | 92 / 103 | 87 / 345 | 79 / 1.533 | 76 / 1.281 | 55 / 2.933 |
| Mittel | 140 / 120 | 104 / 179 | 98 / 329 | 94 / 1.537 | 94 / 1.210 | 94 / 1.350 |
| Fortgeschritten | 111 / 67 | 41 / 155 | 33 / 712 | 33 / 1.322 | 33 / 1.316 | 33 / 4.777 |
| Experte | 119 / 109 | 48 / 158 | 29 / 450 | 28 / 1.912 | 25 / 881 | 18 / 4.199 |

### Schwer

![Verbleibende Leben je Runde, Schwer](docs/balance/leben-schwer.svg)

![Bananen im Besitz je Runde, Schwer](docs/balance/kerne-schwer.svg)

| Kartenklasse | R10 Leben / Bananen | R20 Leben / Bananen | R30 Leben / Bananen | R40 Leben / Bananen | R50 Leben / Bananen | R60 Leben / Bananen | R70 Leben / Bananen | R80 Leben / Bananen |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Anfänger | 81 / 96 | 79 / 151 | 79 / 386 | 79 / 1.689 | 79 / 903 | 79 / 2.421 | 70 / 883 | 70 / 3.002 |
| Mittel | 69 / 122 | 28 / 209 | 27 / 381 | 25 / 1.218 | 23 / 933 | 23 / 1.639 | 16 / 943 | 14 / 2.354 |
| Fortgeschritten | 61 / 160 | 3 / 151 | 1 / – | 1 / – | 1 / – | 1 / – | 1 / – | 1 / – |
| Experte | 53 / 80 | 3 / 161 | 1 / – | 1 / – | 1 / – | 1 / – | 1 / – | 1 / – |

## Wo die Leben verloren gehen (Bot A)

Durchschnittlicher Lebensverlust je Partie in Wächter- und Bossrunden und in allen übrigen Runden zusammen.

- **Leicht:** R10 Wächter 18, R20 Boss 30, R30 Wächter 6, R40 Boss 2; übrige Runden zusammen 19.
- **Mittel:** R10 Wächter 20, R20 Boss 47, R30 Wächter 5, R40 Boss 0, R50 Wächter 1, R60 Boss 1; übrige Runden zusammen 23.
- **Schwer:** R10 Wächter 28, R20 Boss 22, R30 Wächter 1, R40 Boss 0, R50 Wächter 0, R60 Boss 0, R70 Wächter 4, R80 Boss 1; übrige Runden zusammen 23.

## Sanity-Tests

- **Einstiegstest** (650 Bananen, Mittel, zwei Wurfpfeilaffen für je 200 plus erstes Upgrade, danach kein Kauf): 20/20 Läufe auf den Anfängerkarten überstehen Runde 1–5 ohne Lebensverlust (525 von 650 Bananen ausgegeben). ✓
  Bot A übersteht Runde 1–5 auf Mittel in 91 % der Partien ohne Lebensverlust.
- **Wirtschaftstest** (Ziel bis Runde 60 auf Mittel etwa 40.000–60.000 Bananen): Bot A verdient bis Runde 60 im Median 75.877 Bananen (10–90 %: 63.331–125.759, 47 Partien, Startbananen eingerechnet). ✗
  Theoretisch verdienbar (jede Hülle jeder Runde zerstört, Startbananen eingerechnet): Anfänger (M01) 76.326, Mittel (M05) 63.975, Fortgeschritten (M08) 118.318, Experte (M17) 127.402.
- **Vollausbau 5/2** (Mittel): günstigster T01 250 für 8.875 Bananen, teuerster T06 520 für 40.935 Bananen (Vorgabe etwa 9.665–43.410).
- **Turm-Nutzung:** 16/27 Turmtypen bekommen in mindestens einer Bot-Strategie mindestens 0,5 % der Ausgaben (kaum genutzt: T06, T08, T09, T10, T11, T12, T13, T25, T26, T27, T28). ✗
- **Matrix-Test** (je mindestens 3 Turmtypen): energie 24, explosion 23, frost 24, hitze 25, natur 25, saeure 23, stich 10, wucht 25, Tarnung 17, Flieger 24. ✓

### Ausgabenanteil je Turmtyp

| Turm | Freigeschaltet ab Level | Bot A | Bot B | Bot C |
|---|---:|---:|---:|---:|
| T01 Wurfpfeilaffe | 1 | 51.5 % | 5.3 % | 13.0 % |
| T02 Reißnagelwerfer | 1 | 2.8 % | 7.2 % | 11.8 % |
| T03 Bumerangaffe | 3 | 0.9 % | 5.7 % | 12.8 % |
| T04 Biestzähmer | 35 | 10.3 % | 1.3 % | 0.4 % |
| T05 Affenpionier | 15 | 0.0 % | 2.8 % | 0.9 % |
| T06 Superaffe | 45 | 0.0 % | 0.5 % | 0.0 % |
| T07 Himmelswächter | 43 | 0.7 % | 4.8 % | 0.3 % |
| T08 Hubschrauberpilot | 33 | 0.0 % | 0.2 % | 0.1 % |
| T09 Ballonverschrotter | 41 | 0.0 % | 0.0 % | 0.1 % |
| T10 Affenfliegerass | 27 | 0.0 % | 0.0 % | 0.0 % |
| T11 Pfeilschussschütze | 37 | 0.0 % | 0.3 % | 0.4 % |
| T12 Nagelfabrik | 21 | 0.0 % | 0.0 % | 0.4 % |
| T13 Mörseraffe | 31 | 0.0 % | 0.0 % | 0.4 % |
| T14 Zaubereraffe | 7 | 3.8 % | 14.5 % | 8.0 % |
| T15 Eisaffe | 1 | 2.4 % | 5.7 % | 13.8 % |
| T16 Ninja-Affe | 11 | 0.0 % | 2.5 % | 2.1 % |
| T17 Alchemist | 25 | 0.0 % | 1.5 % | 0.7 % |
| T18 Klebstoffschütze | 9 | 14.2 % | 10.1 % | 4.6 % |
| T19 Scharfschützenaffe | 5 | 2.4 % | 22.4 % | 15.5 % |
| T20 Desperado | 17 | 8.7 % | 8.1 % | 0.7 % |
| T21 Bombenwerfer | 1 | 2.0 % | 4.6 % | 12.1 % |
| T22 Druide | 19 | 0.0 % | 1.2 % | 0.9 % |
| T23 Meeraffe | 39 | 0.0 % | 1.1 % | 0.2 % |
| T25 Affendorf | 29 | 0.2 % | 0.0 % | 0.2 % |
| T26 Freibeuteraffe | 23 | 0.0 % | 0.0 % | 0.2 % |
| T27 Affen-U-Boot | 13 | 0.0 % | 0.3 % | 0.5 % |
| T28 Bananenplantage | 6 | 0.0 % | 0.0 % | 0.0 % |

## Bewertung der Abweichungen

- **8 von 12 Zellen** liegen innerhalb von 15 Prozentpunkten am Ziel. Darüber: Leicht auf Fortgeschritten-Karten 95 % statt 75 %, Leicht auf Experte-Karten 85 % statt 55 %, Mittel auf Anfänger-Karten 55 % statt 75 %, Schwer auf Anfänger-Karten 100 % statt 45 %.
- **Leicht ist für einen Spieler, der die normalen Runden hält, kaum zu verlieren:** 200 Leben, und Wächter und Bosse kosten beim Durchbruch höchstens 30 bzw. 60 Leben. Bei 2 Wächtern und 2 Bossen sind das zusammen höchstens 180 Leben, also weniger als der Vorrat. Verlieren kann man Leicht nur, wenn auch gewöhnliche Ballons durchkommen. Bot B und C verlieren deshalb Leicht-Partien, Bot A nur 10 von 80. Die Zielwerte für Fortgeschritten und Experte auf Leicht ließen sich nur mit deutlich mehr Budget erreichen. Das machte Leicht zu einem zweiten Mittel, und über ×2,5 hinaus verlängert mehr Budget ohnehin nur die Runden (siehe Budgetfaktoren). Leicht bleibt deshalb bewusst leicht; 8.6 sagt selbst, dass Menschen besser spielen als Bot A.
- **Schwer auf Anfängerkarten wirkt leichter als Mittel, weil der Bot dort mehr Türme hat.** Auf Schwer rechnet er mit Level 9, auf Mittel je nach Karte mit Level 5 bis 8. Ab Level 9 gibt es den Klebstoffschützen, und der macht den Unterschied. Gegenprobe mit je 12 Partien: Mit Level 5 gewinnt er 3 auf Mittel und 2 auf Schwer, mit Level 9 sind es 12 und 11. Wer Schwer mit Level 5 gerade erst freigeschaltet hat, findet es also schwer genug.
- **Die Karten einer Klasse sind unterschiedlich schwer** (Tabelle „Siegquote je Karte“). Bot A spielt eine Karte sehr gleichförmig und gewinnt sie fast immer oder fast nie. Größte Spannen: Mittel auf Anfänger-Karten M02 20 % bis M04 100 %; Mittel auf Mittel-Karten M05 0 % bis M07 100 %; Mittel auf Fortgeschritten-Karten M11 0 % bis M16 100 %; Mittel auf Experte-Karten M18 0 % bis M19 100 %; Schwer auf Mittel-Karten M05 0 % bis M06 57 %; Schwer auf Fortgeschritten-Karten M08 0 % bis M16 50 %. Auf Mittel gewinnt er so gut wie nie auf M05 (2 Wege), M11 (2 Wege), M13 (4 Wege), M14 (4 Wege), M15 (5 Wege), M18 (4 Wege). Die Klassenmittel treffen das Ziel. Einzelne Karten anzugleichen hieße, ihre Eigenheiten zu glätten; dafür gibt es bewusst kein Datenfeld je Karte. Die Regel-Box sagt vor jeder Partie, worauf es auf der Karte ankommt.
- **Die Bots stehen in 11 von 12 Zellen in der erwarteten Reihenfolge A ≥ B ≥ C.** Planvolles Spiel mit vielen Turmtypen lohnt sich also, und wer schwach spielt, gewinnt höchstens 67 % (Bot C, auf Leicht).
- **Bot-Korrektur vor dem Endlauf:** Bot A kaufte mit 550 Startbananen (Schwer) manchmal einen einzigen teuren Turm, der Runde 1 nicht hält (M17: jede Partie in Runde 3 verloren). Sein erster Turm kostet jetzt höchstens die Hälfte der Bananen, sofern es einen solchen gibt. Das betrifft nur den Bot, nicht das Spiel (Begründung in DECISIONS.md).

## Bananenplantage (T28)

Alle Kapitel davor beschreiben das Spiel ohne Plantage. Für die Plantage kommen 480 Partien und 135 Messpartien dazu.

- **Bot A** darf bis zu 2 Plantagen bauen, wenn sie sich nach seiner Rechnung in der restlichen Partie bezahlt machen und die Verteidigung hält.
- **Bot D „Farmer“** baut so früh wie möglich 3 Plantagen und steckt danach fast alles in Türme.
- **Sammelquote:** Von Hand holen die Bots 85 % der Bananen, Geldsäcke und Markt liefern alles.
- **Vergleich:** gleiche Karten und Startwerte wie Bot A ohne Plantage, jede Partie hat also ihr Gegenstück.

### Rundendauer und Richtwert

| Modus | Anfänger | Mittel | Fortgeschritten | Experte |
|---|---:|---:|---:|---:|
| Leicht | 54 s | 51 s | 63 s | 66 s |
| Mittel | 65 s | 55 s | 77 s | 80 s |
| Schwer | 56 s | 56 s | 72 s | 69 s |

Mittlere Dauer von Runde 20 bis 60 in Spielzeit. Je länger eine Runde dauert, desto mehr Bananen fallen. Als Richtwert gelten 350 bis 450 Bananen bei 57,5 s; auf Mittel-Karten (55 s) entspricht das **337 bis 433**.

### Pfade × Kaufrunde × Modus

Eine geschenkte Plantage läuft in gewonnenen Partien von Bot A auf Mittel-Karten mit, ohne dass er sie kennt. Sie wird sofort auf 5/2/0 ausgebaut (Nebenpfad mit dem besten Ertrag) und voll abgeerntet. „Bezahlt“ ist die Runde, ab der Kaufpreis und Ausbau wieder drin sind, „Gewinn“ der Überschuss am Ende der Partie.

| Modus | Kauf vor Runde | A Ernte (A5 B2) | B Bank (B5 A2) | C Markt (C5 B2) |
|---|---:|---|---|---|
| Leicht | 4 | 432/Runde, bezahlt R12, Gewinn 12.387 | 436/Runde, bezahlt R12, Gewinn 12.723 | 292/Runde, bezahlt R17, Gewinn 7.056 |
| Leicht | 10 | 432/Runde, bezahlt R17, Gewinn 10.044 | 436/Runde, bezahlt R17, Gewinn 10.225 | 292/Runde, bezahlt R21, Gewinn 5.464 |
| Leicht | 20 | 431/Runde, bezahlt R27, Gewinn 5.633 | 415/Runde, bezahlt R28, Gewinn 5.304 | 291/Runde, bezahlt R33, Gewinn 2.457 |
| Leicht | 36 | 480/Runde, nie bezahlt, Gewinn −1.022 | 461/Runde, nie bezahlt, Gewinn −1.117 | 324/Runde, nie bezahlt, Gewinn −2.038 |
| Mittel | 4 | 460/Runde, bezahlt R14, Gewinn 21.405 | 442/Runde, bezahlt R14, Gewinn 15.890 | 304/Runde, bezahlt R19, Gewinn 11.552 |
| Mittel | 10 | 461/Runde, bezahlt R19, Gewinn 19.055 | 424/Runde, bezahlt R19, Gewinn 13.231 | 304/Runde, bezahlt R25, Gewinn 9.975 |
| Mittel | 20 | 460/Runde, bezahlt R29, Gewinn 14.845 | 425/Runde, bezahlt R29, Gewinn 9.560 | 307/Runde, bezahlt R35, Gewinn 8.286 |
| Mittel | 36 | 483/Runde, bezahlt R45, Gewinn 8.055 | 439/Runde, bezahlt R45, Gewinn 6.939 | 325/Runde, bezahlt R50, Gewinn 3.824 |
| Schwer | 4 | 465/Runde, bezahlt R13, Gewinn 36.943 | 425/Runde, bezahlt R14, Gewinn 32.061 | 321/Runde, bezahlt R18, Gewinn 24.022 |
| Schwer | 10 | 465/Runde, bezahlt R19, Gewinn 34.464 | 439/Runde, bezahlt R19, Gewinn 20.440 | 322/Runde, bezahlt R24, Gewinn 22.263 |
| Schwer | 20 | 464/Runde, bezahlt R30, Gewinn 29.914 | 413/Runde, bezahlt R30, Gewinn 24.272 | 322/Runde, bezahlt R36, Gewinn 19.122 |
| Schwer | 36 | 504/Runde, bezahlt R45, Gewinn 23.466 | 459/Runde, bezahlt R45, Gewinn 18.846 | 349/Runde, bezahlt R50, Gewinn 14.655 |

Baut man vor Runde 4 und bezahlt jede Stufe aus dem Ertrag der Plantage selbst, ist sie auf Mittel so weit im Plus: A Ernte R22, B Bank R24, C Markt R30.

![Bananen pro Runde auf Leicht: A Ernte, B Bank, C Markt](docs/balance/plantage-leicht.svg)

![Bananen pro Runde auf Mittel: A Ernte, B Bank, C Markt](docs/balance/plantage-mittel.svg)

![Bananen pro Runde auf Schwer: A Ernte, B Bank, C Markt](docs/balance/plantage-schwer.svg)

### Siegquoten mit und ohne Plantage

| Modus | Karten | Bot A ohne | Bot A mit | Unterschied | Bot D „Farmer“ | Partien |
|---|---|---:|---:|---:|---:|---:|
| Leicht | Anfänger | 95 % | 95 % | +0 | 95 % | 20 + 20 |
| Leicht | Mittel | 75 % | 75 % | +0 | 70 % | 20 + 20 |
| Leicht | Fortgeschritten | 95 % | 90 % | −5 | 65 % | 20 + 20 |
| Leicht | Experte | 85 % | 70 % | −15 | 75 % | 20 + 20 |
| Mittel | Anfänger | 55 % | 65 % | +10 | 55 % | 20 + 20 |
| Mittel | Mittel | 65 % | 65 % | +0 | 60 % | 20 + 20 |
| Mittel | Fortgeschritten | 60 % | 65 % | +5 | 40 % | 20 + 20 |
| Mittel | Experte | 40 % | 60 % | +20 | 35 % | 20 + 20 |
| Schwer | Anfänger | 100 % | 95 % | −5 | 100 % | 20 + 20 |
| Schwer | Mittel | 30 % | 30 % | +0 | 30 % | 20 + 20 |
| Schwer | Fortgeschritten | 10 % | 10 % | +0 | 5 % | 20 + 20 |
| Schwer | Experte | 5 % | 0 % | −5 | 0 % | 20 + 20 |

### Nutzung

| Bot | Plantagen je Partie | erste Plantage | Ernte A3+ | Bank B3+ | Markt C3+ | verdorben |
|---|---:|---:|---:|---:|---:|---:|
| A | 0,4 | R23 | 50 % | 28 % | 19 % | 8 % |
| D | 0,6 | R14 | 37 % | 42 % | 16 % | 7 % |

### Zielwerte

1. ✓ **Ertrag 5/2/0** (Runde 20 bis 60, Mittel, Mittel-Karten): A 460, B 442, C 304 pro Runde. Ziel: Wer selbst einsammelt (A), verdient am meisten, die Bank (B) knapp dahinter, der Markt (C) ohne jeden Handgriff 60 bis 85 % von A. Gemessen: 66 %. Beste Einzelrunde A 910, B 697, C 541.
2. ✓ **Amortisation:** Kauf vor Runde 4 mit sofortigem Vollausbau ist in Runde 14 bis 19 bezahlt (Ziel: frühestens 14 bis 18), aus eigenem Ertrag ausgebaut in Runde 22 bis 30. Kauf vor Runde 36: erst in Runde 45 bis 50 von 60, bis zum Ende bleiben im Mittel 6.273 Bananen.
3. ! **Siegquote** Bot A mit gegen ohne Plantage (Ziel: höchstens 10 Punkte Unterschied): Zielzelle +0 Punkte (65 statt 65 %). Weitere Zellen mit Grundquote ab 30 %, in denen noch etwas zu gewinnen ist: Leicht/Anfänger +0, Leicht/Mittel +0, Leicht/Fortgeschritten −5, Leicht/Experte −15, Mittel/Anfänger +10, Mittel/Fortgeschritten +5, Mittel/Experte +20, Schwer/Mittel +0. Bot D „Farmer“ gewinnt 53 %, Bot A in denselben 240 Partien 60 % (nur D gewinnt 8-mal, nur A 26-mal).
4. ✓ **Einkommen** bis Runde 60, Grenze +60 %: Bot A mit bis zu 2 Plantagen verdient auf Mittel (Mittel-Karten) +14 %, Bot D +9 %. Drei Plantagen bis zur letzten Runde kamen in keiner Partie vor.
5. ✓ **Einstieg:** Die Plantage kostet 1.000, zum Start gibt es auf Mittel 650 Bananen. Der Einstiegstest gilt unverändert.

### Bewertung

- **Alle drei Pfade lohnen sich, je nach Spielweise.** Wer in Pfad A wie die Bots 85 % der Bananen erwischt, erntet 391 pro Runde, wer alles holt 460. Die Bank bringt 442 und muss nur ab und zu geleert werden, der Markt ohne jeden Handgriff 304.
- **Begründete Abweichung bei der Siegquote:** Auf Experte-Karten hilft die Plantage mehr als gewollt (+20 Punkte auf Mittel). Eine Runde dauert dort rund 80 s statt 55 s, es fallen also mehr Bananen. Bei 20 Partien je Zelle liegt der Unterschied noch im Zufallsbereich.
- **Drei Plantagen sprengen die Wirtschaft nicht, weil sie erst nach und nach stehen.** Drei Stück samt Ausbau kosten rund 12.000 Bananen, und kein Bot baut in der gemessenen Zeit eine dritte. Stünden alle drei von Anfang an voll ausgebaut, wären es rechnerisch +81 % (Runde 20 bis 60, ohne Abzug der Kosten).
- **Schwer ist nur grob gemessen:** je Zelle 20 Partien, das streut um rund 15 Punkte. Die Unterschiede dort reichen von −5 bis +0 Punkten und erlauben keine Aussage je Kartenklasse.
- **Wer zu früh nur auf Plantagen spart, verliert öfter.** Von 240 gleichen Partien gewinnt nur Bot D 8, nur Bot A 26. Bot D stellt die Plantage im Schnitt fast zehn Runden früher auf, und dann fehlt ihm die Verteidigung. Das ist gewollt: Eine Plantage soll eine Abwägung sein.
- **Bot A entscheidet nach Rechnung.** Er baut eine Plantage nur, wenn sie sich in der restlichen Partie lohnt und seine Verteidigung die nächsten Runden hält. Auf manchen Karten baut er deshalb keine.
- **Vorlauf ×3:** Bananen kommen und verderben dreimal so schnell. Pfad A ist dort stressig, Pfad C löst das. Ein Ladetipp und ein Hinweis von Ranka sagen das im Spiel.

### Werte der Plantage

- **Pfade wie in der Vorlage:** A erntet mehr und wertvollere Bananen, B sammelt auf einem Konto mit Zinsen, C holt alles von selbst ab.
- **Zahlen auf unsere Runden umgerechnet.** Eine Runde dauert bei uns 50 bis 90 s, Preise und Erträge passen zu unseren Türmen und nicht zum Original.
- **IAF-Kredit** bringt unterm Strich nichts dazu, er verschiebt nur Geld nach vorn. In den Messpartien ist er deshalb herausgerechnet, Affennomie (B5) zählt als Ertrag.
- Geblieben sind: Kaufpreis 1.000, höchstens 3 Plantagen je Spieler, Freischaltung ab Level 6.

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
| Schwer | Doppel-HP-Zeppeline | 3–80 | 2 von 6 (R70–80) | 2 von 6 (R18–80) |
| Schwer | Halbe Bananen | 3–80 | 4 von 6 (R20–80) | 2 von 6 (R11–80) |
| Schwer | Alternative Ballonrunden | 3–80 | 3 von 6 (R15–80) | 4 von 6 (R12–80) |
| Schwer | Unplatzbar | 6–100 | 4 von 6 (R15–100) | 1 von 6 (R10–100) |
| Schwer | Schimpansen | 6–100 | 2 von 6 (R20–100) | 1 von 6 (R10–100) |

Damit jede Spielart zu gewinnen ist, kommen in den schweren weniger Ballons, von denen jeder etwas mehr einbringt. Die Werte stehen in `data/spielarten.json`, die Gründe in DECISIONS.md. Neu messen: `npm run balance:arten`.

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

## Datenanpassungen für die 27 neuen Türme

- **Rundenbudget** (`balance.json`): 30 + 12·R + 0,85·R^1,95 → 20 + 7·R + 0,8·R^2,05. Die ersten 25 Runden sind leichter, ab Runde 35 kommen mehr Ballons. Die neuen Türme sind in den ersten beiden Stufen schwächer und ab Stufe 3 bis 4 viel stärker als die alten.
- **Bananen je Gefahrenpunkt:** 0,55 → 0,62. Damit bleibt das Geld der ersten Runden trotz weniger Ballons etwa gleich.
- **Schwer:** Startbananen 550 → 650, Budget ×1,15 → ×1,20, Bananen ×0,95 → ×0,88.
- **Budgetfaktor der Karten:** Anfänger 0,80 → 1,15, Mittel 0,80 → 0,90, Fortgeschritten 2,20 → 2,00, Experte 2,60 → 2,20; er wächst jetzt über 50 statt 20 Runden an.
- **Boss-Faktor der Karten:** Anfänger 1,0 → 2,2, Mittel 0,9 → 1,1, Fortgeschritten 3,6 → 4,5, Experte 4,75 → 3,9.
- **Türme:** Wurfpfeilaffe Pfad A ×1,15 und Pfad C ×1,20 teurer; Klebstoffschütze Pfad A ×1,25 teurer und in Stufe 4 und 5 schwächer. Beide waren in jeder Partie die beste Wahl.
- **Bot A spielt besser als früher:** Er sieht beim Bauen, was ein Turm später kann, plant nur, was in etwa acht Runden bezahlbar ist, und baut sofort nach, wenn Ballons durchkommen. Helden, Startgeschenke und Turm-XP nutzt er nicht.

## Datenanpassungen in Phase 10 (alte Türme)

- **Wächter- und Boss-Hüllen** (`enemies.json`): W1 120 → 38, W2 700 → 170, W3 3.200 → 1.700, W4 11.000 → 4.500, B1 900 → 100, B2 3.000 → 600, B3 9.000 → 3.400, B4 25.000 → 9.000. Das sind die Werte auf Anfänger- und Mittelkarten; mit den Prompt-Werten verlor Bot A dort fast jede Partie am ersten Boss.
- **Boss-Faktor je Kartenschwierigkeit** (neu, `modes.json` → `bossHpFaktor`): Anfänger ×1, Mittel ×0,9, Fortgeschritten ×3,6, Experte ×4,75. Auf den schweren Karten liegen Wächter und Bosse damit wieder in der Größenordnung des Prompts (B3 auf Fortgeschritten 12.240, auf Experte 16.150; B4 32.400 bzw. 42.750).
- **Pflege des Herzbaum-Pflegers stapelt nicht mehr** (Regelkorrektur): Leben und Schild am Rundenende kommen vom stärksten T24, wie es für alle Buffs gleichen Turmtyps schon galt. Vorher heilten mehrere voll ausgebaute Pfleger jeden Boss-Durchbruch sofort weg, und Bot A gewann zwei der vier Expertenkarten mit jedem Boss-Faktor (auch ×16).
- **B1 „Der Walzenkönig“:** die zweite Phase beginnt bei 85 % statt 70 % der Hülle. Die erste Phase ist gegen Stich und Wucht immun, und genau das sind die Schadensarten der ersten Türme.
- **Budgetfaktor der Kartenschwierigkeit:** Anfänger 0,90 → 0,80, Mittel 1,00 → 0,80, Fortgeschritten 1,10 → 2,20, Experte 1,25 → 2,60.
- **Anlauf der Kartenschwierigkeit** (neu, `balance.json` → `budget.schwierigkeitAnlauf` = 20): der Kartenfaktor steigt von ×1 in Runde 0 linear bis Runde 20 auf seinen vollen Wert. Sonst stirbt ein Expertenspieler mit 550 Startkernen in Runde 2.
- **Modi:** Leicht Budget ×0,80 → ×1,00 (bleibt durch 200 Leben, ×0,85 Turmkosten und ×1,1 Kerne klar leichter); Schwer Turmkosten ×1,10 → ×1,05 und Kerne ×0,90 → ×0,95 (Budget ×1,15 bleibt).
- **Bewegungssperre** (neu, `balance.json` → `bewegungsSperre`): nach einem Rückstoß ist ein Rostling 0,25 s gesperrt (Wächter/Bosse 1 s), ein neuer Rückwärtslauf frühestens 2 s (3 s) nach dem letzten. Vorher hielt ein schneller Kettenpeitscher mit Schwungrad (T03 A4) jeden Boss dauerhaft fest.
- Unverändert: Kerne je GP (0,55), TierFaktoren und Preise, alle Turmwerte.

Begründungen stehen in DECISIONS.md. Neu erzeugen: `npm run balance` (alle Zellen) oder `npm run balance -- --report-only`.

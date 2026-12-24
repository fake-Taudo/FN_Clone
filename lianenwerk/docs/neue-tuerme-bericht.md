# 27 neue Affentürme

Stand 24.12.2026. Freigegeben und veröffentlicht (Commit `42a9416`).

## Was neu ist

| Bereich | Inhalt |
|---|---|
| Türme | Alle alten Türme sind durch die 27 aus der Liste ersetzt: 7 Primär, 7 Militär, 7 Zauberer, 6 Unterstützung. Turm- und Upgrade-Namen wie im Video, alle Erklärtexte selbst geschrieben |
| Upgrades | 405 Upgrades (drei Pfade mit fünf Stufen). Wirkung wie im Original, die Zahlen passen zu unseren Ballons, Runden und Preisen |
| Aussehen | Eigene Zeichnungen im Stil der Videos, von vorne, mit beweglichen Armen, Waffen und Geräten. Ab Stufe 3 sieht jeder Pfad deutlich anders aus. Dazu 405 eigene Symbole |
| Animationen | Jeder Turm hat eine Bewegung, die zu seiner Waffe passt: Werfen, Rückstoß, Zielen, Zaubern, Fliegen, Tauchen, Fahren |
| Steuerung | Hubschrauberpilot: Verfolgen von Anfang an einstellbar. Mörseraffe und Pfeilschussschütze: Taste „Ziel festlegen“ mit rotem Zielkreuz. Der Pfeilschussschütze zielt ab Stufe 4 des unteren Pfads auf Wunsch selbst |
| Klänge | Ein eigener Schussklang je Turm |
| Alte Spielstände | Laufen weiter. Die alten Türme verschwinden, ihr voller Wert kommt als Bananen zurück |
| Freischaltung | Neue Reihenfolge über Level 1 bis 45, der Superaffe kommt zuletzt |

Helden und Ranka sind geblieben, Paragons gibt es nicht. Beides war so gewünscht.

## Bewusst anders als im Original

- Der Support-Chinook versetzt keine anderen Affen.
- Der Himmelswächter hat bei „Zephyr-Sinn“ keine eigene Zieleinstellung.
- Der Biestzähmer wirft ohne Tier Knochen, und mehrere Zähmer verbinden ihre Tiere nicht.
- Höchstens drei Bananenplantagen je Spieler, wie bisher.

## Schwierigkeit

528 simulierte Partien, der stärkste Bot („Allrounder“) gewinnt so oft:

| Modus | Anfänger | Mittel | Fortgeschritten | Experte |
|---|---:|---:|---:|---:|
| Leicht | 100 % | 90 % | 90 % | 80 % |
| Mittel | 60 % | 70 % | 75 % | 35 % |
| Schwer | 95 % | 45 % | 25 % | 10 % |

- Neun von zwölf Werten liegen nah am Ziel. Leicht auf Experte-Karten, Mittel auf Fortgeschrittenen-Karten und Schwer auf Anfängerkarten sind leichter als geplant.
- Schwer auf Anfängerkarten hängt am Level: Mit Level 5, also direkt nach dem Freischalten, gewinnt der Bot 2 von 12 Partien, mit Level 9 sind es 11 von 12.
- Die Bananenplantage ist eine Möglichkeit, keine Pflicht: Der Bot gewinnt mit und ohne sie etwa gleich oft. Wer zu früh nur auf Plantagen spart, verliert öfter.
- Mit Menschen ist die Schwierigkeit nicht getestet. Alle Zahlen stehen in `BALANCE_REPORT.md`.

## Geprüft

| Prüfung | Ergebnis |
|---|---|
| Einheitentests | 611 von 611 grün, dazu 2 Tests mit Zeitmessung |
| Typen, Daten, Upgrade-Texte, Begriffe, Server (`npm run check`) | grün |
| Spiel im Browser durchspielen, Desktop, iPad, iPhone, Android, Koop (`test:ui`) | bestanden |
| 389 Bildschirme: nichts abgeschnitten, Tippflächen, Schrift, Kontrast | 6 von 6 grün |
| Abläufe, Bedienung, Zugänglichkeit, Farben | 281 von 281 grün |
| Ballons und Musik unverändert | grün |
| Bananenplantage, Gesamtprüfung | 11 von 12 grün; der zwölfte Punkt baute noch den alten Erntepfad aus, nach der Korrektur einzeln wiederholt und grün |
| Leistung: 273 Ballons und offenes Turm-Fenster, iPad-Profil mit gedrosselter CPU | 18,8 ms Rechenzeit je Bild (Grenze 33,3 ms) |
| Leistung: 1.560 Objekte auf dem Feld | 4,3 ms je Rechenschritt in 95 % der Fälle (Grenze 8 ms) |

Nicht geprüft: ein echtes iPad oder iPhone. Die Werte stammen aus einem Browser, der diese Geräte nachstellt.

# Neuer Look, Turm-XP, Helden und Tagesgeschenk

Stand 23.12.2026, Branch `ui-overhaul`. Paul hat die Freigabe am 23.12.2026 erteilt, der Stand liegt auf dem Live-Branch.

## Was neu ist

| Bereich | Inhalt |
|---|---|
| Hauptmenü | Dorf am Wasser mit Hütte, Herzbaum, Windmühle und Truhe. Unten Affen, Helden, Spielen, Zusammen, Werkbuch; oben Level-Stern, Einstellungen, Profil, Info |
| Alle Bildschirme | Blaue Tafeln, Holz, orange Titelbänder, Knöpfe mit weißem Rand. Titelschrift Lilita One, Fließtext Fredoka |
| Zeichnungen | 28 Affen, alle Upgrade- und Menüsymbole und drei Helden, als Vektor im Code gezeichnet. Karten und Ballons sind geblieben |
| Turm-XP | Türme sammeln nach jeder Runde XP. Stufe 2 bis 5 jedes Pfads werden damit einmalig und dauerhaft freigeschaltet. Türme, die ein Spieler schon hatte, bleiben komplett offen |
| Helden | Ambra (sofort), Bronja (Level 8), Lunis (Level 18). Einer je Partie, zehn Stufen, zwei Fähigkeiten (ab Stufe 3 und 7). Steigt nach jeder Runde auf oder sofort gegen Bananen |
| Tagesgeschenk | Fünf Tage: 100 bis 500 XP und 75 bis 400 Startbananen für die nächste Solo-Partie. Verpasste Tage setzen nichts zurück |

Figuren, Gebäude, Logo, Namen und Texte sind eigene Arbeiten. Übernommen ist der Aufbau der Vorlagen, keine einzelne Zeichnung.

## Geprüft

| Prüfung | Ergebnis |
|---|---|
| `npm run check` (Typen, Daten, Texte, Tests, Leistung, Koop-Last) | grün, 538 Tests |
| `npm run test:ui` | bestanden |
| Funktionsdurchlauf, Eingabe, Pfadfarben (`check-ui`, 4 Größen) | 138 von 139 grün; der Fund (Kopf der Kartenwahl bei „Sehr groß“ hochkant) ist behoben, der Teil danach 39 von 39 grün |
| Tagesgeschenk, Helden, Turm-XP im Browser (`tests/ui/neues.mjs`, 3 Größen) | grün |
| Messung aller 340 Bildschirme (Überlauf, Tippflächen, Schrift, Kontrast) | 11 Kontrast-Funde an zwei Stellen (Ping im Koop, Preis in der Kurzinfo), behoben und die betroffenen Bildschirme nachgemessen |
| Bananen-Gesamtprüfung mit Spieltest | 12 von 12 grün |
| Ballon-Prüfung (Begriffe, Katalog, Klang) | ein Altbegriff in einem Heldentext, behoben, Scan danach grün |
| Partien ohne Held | bitgenau wie vor dem Umbau |
| Rechenzeit je Bild mit gut 200 Ballons | iPad-Größe bei 4× gedrosseltem Prozessor 16,6 ms (erlaubt 33,3), Rechner 2,3 ms (erlaubt 16,7) |
| Heldenstärke | siehe `DECISIONS.md`: mit jedem Helden 4 von 4 Partien gewonnen, ohne 3 von 4 |

Bilder: `docs/ui-screens/neuer-look/` (iPad quer und hochkant).

## Offen

- **Helden auf Schwer und Experte** sind nicht gemessen. Der Vergleich lief auf Leicht und Mittel mit einem Startwert je Held.
- **Bildrate auf einem echten iPad** ist weiter nur gerechnet, nicht gemessen.
- **Koop braucht einen Server mit derselben Version** (Netzprotokoll 4). Auf der Live-Seite läuft bisher nur Solo.

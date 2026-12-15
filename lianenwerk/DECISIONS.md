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

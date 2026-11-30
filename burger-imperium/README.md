# Burger-Imperium

Ein Burger-Tycoon für den Browser (Desktop und Handy). Du startest als Kassierer in einem kleinen Burger-Van auf einem Supermarkt-Parkplatz, ziehst in eine gekaufte Burgerbude, dann in ein Restaurant mit Drive-in und baust schließlich eine Kette mit acht Filialen und einem Flagship-Hochhaus auf. Den Namen deines Restaurants legst du beim ersten Start selbst fest.

Reines HTML, CSS und JavaScript (ES-Module) mit HTML5 Canvas, ohne Frameworks und ohne externe Bild- oder Audiodateien. Grafik und Töne werden im Code erzeugt, die Schrift (Fredoka, SIL Open Font License) liegt lokal in `fonts/`.

## Starten

ES-Module laufen nicht per Doppelklick auf `index.html` (`file://`). Starte deshalb im Ordner `burger-imperium` einen lokalen Server:

```bash
python3 -m http.server 8000
```

Dann im Browser `http://localhost:8000` öffnen. Jeder andere statische Server funktioniert genauso.

## Steuerung

- PC: WASD oder Pfeiltasten
- Handy: virtueller Joystick unten links
- Einsammeln, Abgeben, Kassieren und Bezahlen an Bauplätzen passieren automatisch, sobald du in der Zone stehst
- Am Einkaufs-PC und an der Menütafel öffnet sich das passende Menü von selbst
- F3 (PC) oder Dreifach-Tipp oben rechts (Handy): Debug-Overlay mit FPS, Framezeit und Test-Werkzeugen (Zeitraffer, Startgeld, nächste Etappe). Abschaltbar über `DEBUG_ENABLED` in `src/config.js`

## Balancing ändern

Alle Zahlen stehen zentral an drei Stellen:

- `src/config.js`: Palette, Animationsdauern, Spielerwerte, Wirtschaft (fairer Preis, Trinkgeld, Sterne, Offline-Deckel), Upgrade-Kosten, Kundentypen und Preiszonen, Zutaten mit Preisen und Geschmack, Einkauf und Lieferanten, Ruf, Ereignisse, Meilensteine
- `src/stages.js`: Etappen als Daten (Van, Bude, Restaurant; Filialen und Flagship werden daraus erzeugt), mit Map, Stationen, Bauplätzen samt Kosten und Level, Preisniveau, Kundenmix
- `src/locations.js`: Filialen der Expansion (Reihenfolge, Kundschaft, Spezialzutat, Position auf der Weltkarte, Kosten der ersten Filiale)

Geschmacksregeln (Kombis und Grenzen) stehen in `src/menu.js`.

## Dateien

| Datei | Inhalt |
|-------|--------|
| `index.html`, `style.css` | Seite und Oberfläche |
| `src/game.js` | Hauptschleife (fester Zeitschritt mit Render-Interpolation), Standort laden, Interaktionen, Wirtschaft, Kamera, Bauplätze |
| `src/render.js` | eigene 2,5D-Render-Schicht: Quader mit drei Flächen (`box`), Schatten, Figuren, Gegenstände, Icons, Boden-Cache |
| `src/anim.js` | Easing, Tweens, Timelines, Federn, Objekt-Pools, Partikel, Popups, Münzflug |
| `src/world.js` | Map, Kollision, Wegfindung, Deko und Gebäude, Gegenstandsstapel |
| `src/player.js` | Spielerfigur und gemeinsame Figuren-Animation |
| `src/stations.js` | Stationen und Ausgabe/Kasse |
| `src/customers.js` | Kunden, Schlange, Kundenwahl, Drive-in-Autos |
| `src/workers.js` | Mitarbeiter (Koch, Kassierer, Auffüller, Lagerarbeiter, Service, Drive-in, Reinigung, Lieferfahrer) |
| `src/supply.js` | Zutaten, Einkauf, Lieferant, Lieferzone, Lager, Auto-Nachbestellung |
| `src/menu.js` | Rezepte, Geschmack, fairer Preis, Nachfrage, Kundenwahl |
| `src/editor.js` | Burger-Editor und Preis-Oberfläche |
| `src/stages.js`, `src/locations.js` | Daten der Etappen und Filialen |
| `src/worldmap.js` | Weltkarte, Filialen, Manager, passives Einkommen, Offline, Sterne, Franchise, Event-Truck |
| `src/cutscene.js` | Etappen-Übergänge |
| `src/ui.js` | HUD, Menüs, Joystick, Toasts, Banner |
| `src/audio.js` | Soundeffekte und Musik per Web Audio API |
| `src/save.js` | Spielstand (localStorage, mit Versionsnummer) |

Der Spielstand wird alle 5 Sekunden und beim Schließen gespeichert. Offline-Einnahmen gibt es nur für Standorte mit Manager, höchstens 2 Stunden (`ECON.OFFLINE_MAX_H`).

Entwicklungsfortschritt: `fortschritt.html`.

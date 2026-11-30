# Master Prompt: Fast-Food-Tycoon (Browser-Game)

Du bist ein erfahrener Browser-Game-Entwickler. Baue ein komplett neues, spielbares Tycoon-Spiel im Stil von Monkey Mart (Idle/Tycoon im 2,5D-Look, Figur wird frei in alle Richtungen gesteuert), aber mit eigenem Setting und eigener Identität.

## Konzept

Ein Burger-Tycoon. Der Spieler ist ein klassischer Kassierer mit Mütze und Schürze, der in einem kleinen Burger-Van auf dem Parkplatz eines Supermarkts anfängt. Dort macht er zuerst alles selbst: braten, ausgeben, kassieren. Mit dem verdienten Geld baut er sein Restaurant Etappe für Etappe aus, bis zur Kette mit vielen Filialen. Die Zutaten bestellt er an einem Einkaufs-PC, ein Lieferant bringt sie, sie kommen ins Lager und von dort an die Stationen. Aus den Zutaten entwirft er eigene Burger, stellt sein Menü zusammen und legt die Preise selbst fest, und die Kunden entscheiden selbst, was sie kaufen. Später übernehmen Mitarbeiter Aufgaben, der Spieler kann aber immer selbst mithelfen.

Alle Spieltexte sind auf Deutsch.

## Restaurantname (Kernfeature)

- Beim ersten Start gibt der Spieler seinem Restaurant einen Namen (z. B. "Pauls Burgerladen").
- Eingabefeld mit Standardvorschlag, maximal 20 Zeichen. Leere Eingabe oder nur Leerzeichen ergibt den Standardnamen. Der Name wird nur als Text ausgegeben (kein `innerHTML`).
- Der Name steht groß auf dem Schild des jeweiligen Standorts (Van-Dach bzw. Markise, später Schild über dem Eingang). Bei langen Namen passt sich die Schriftgröße automatisch an. Ab der Bude steht er außerdem auf freischaltbaren Verpackungen.
- Speicherung in localStorage, beim nächsten Besuch ist er wieder da. Im Menü umbenennbar.
- Eigene Marke: keine Logos, Farbkombinationen, Namen oder Maskottchen von echten Ketten (kein McDonald's-Look).

## Kernschleife (erste 2 Minuten)

1. Start im Burger-Van auf dem Supermarkt-Parkplatz: nur der Grill. Der Spieler steht davor und brät automatisch Patties, die er trägt.
2. Er legt sie automatisch am Ausgabefenster ab (im Van sind Theke und Kasse dasselbe Fenster).
3. Der erste Kunde kommt, der Spieler steht am Fenster und kassiert.
4. Spätestens nach ca. 20 Sekunden reicht das Geld für das erste Upgrade (Fritteuse mit Pommes).
5. Danach alle paar Sekunden etwas Neues: Getränkekühlschrank, größeres Ausgabefenster, längere Kundenschlange. Der erste Helfer folgt bei Level 3 (siehe Etappe 1).

Regel: Der Spieler hat immer etwas zu tun, ist nie überfordert, und jedes Upgrade ist sofort am Standort sichtbar.

Hinweis: Auf Level 1 sind Zutaten gratis und unbegrenzt, damit die ersten Minuten nicht ausgebremst werden. Der Einkauf wird erst ab Level 2 eingeführt (siehe "Einkauf, Lieferant und Lager"). Es gibt zunächst nur den festen Burger "Klassiker" zu einem festen Preis. Eigene Burger und Preise kommen ab Level 4 (siehe "Eigene Burger, Menü und Preise").

## Mitarbeiter und Mithelfen

- Pro Station kann ein Mitarbeiter angeheuert werden (Koch, Kassierer; weitere Rollen stehen in den Etappen). Dazu kommen der Auffüller, der Zutaten selbstständig aus dem Lager an die Stationen bringt, und ab der Bude der Lagerarbeiter, der Lieferungen ins Lager räumt (siehe "Einkauf, Lieferant und Lager"). Der Spieler wird so vom Arbeiter zum Manager.
- Mitarbeiter sind upgradebar (Lauftempo, Produktion, Kapazität). Auch Stationen haben je 5 Upgrade-Stufen (Tempo, Kapazität, Gewinn pro Produkt).
- Mithelfen lohnt sich immer, ist aber nie Pflicht: Arbeitet der Spieler selbst an einer Station, ist sie doppelt so schnell wie mit dem Mitarbeiter allein (Faktor in `config.js`).

## Einkauf, Lieferant und Lager

Zutaten fallen nicht vom Himmel: Der Spieler bestellt sie an einem Einkaufs-PC, ein Lieferant bringt sie, sie müssen ins Lager, und von dort kommen sie an die Stationen. Je besser der Laden, desto besser wird die Logistik.

### Kreislauf

1. **Einkaufs-PC** (im Van ein Laptop): Steht der Spieler davor, öffnet sich automatisch das Einkaufsmenü, und es schließt sich, wenn er weggeht. Das Spiel läuft dabei weiter. Auf dem Handy erscheint das Menü am Rand, sodass der Joystick bedienbar bleibt. Dort kauft er Zutaten (Patties, Brötchen, Salat, Käse, Kartoffeln, Getränke, Eis ... je nach Etappe) in Paketen (z. B. 10, 50, 200 Stück) für Münzen. Größere Pakete sind pro Stück günstiger. Pro Zutat sind Bestand, Verbrauch pro Minute und Preis sichtbar, bei niedrigem Vorrat gibt es eine freundliche Warnung.
2. **Lieferant:** Nach der Bestellung kommt nach einer kurzen Lieferzeit ein Lieferant (kleine Fahranimation, mit Hupen und Winken) und stellt die Kisten in der **Lieferzone** ab. Je besser der Laden (Level, Ruf, Etappe), desto besser der Lieferant: kürzere Lieferzeit, größere Pakete, mehr Mengenrabatt.
3. **Lager:** Die Kisten müssen von der Lieferzone ins Lager gebracht werden. Der Spieler macht das selbst: an der Lieferzone einsammeln, am Lager abgeben (automatisch, sobald er davorsteht). Das Lager hat eine Kapazität, die man upgraden kann. Ist es voll, bleiben die Kisten in der Lieferzone stehen, nichts geht verloren.
4. **Stationen auffüllen:** Jede Station hat einen kleinen Vorrat. Der **Auffüller** holt Zutaten selbstständig aus dem Lager und bringt sie an die Stationen. Ohne Auffüller macht der Spieler das selbst: im Lager einsammeln, an der Station abgeben (automatisch).
5. **Lagerarbeiter** (ab der Bude): bringt die Kisten selbstständig von der Lieferzone ins Lager. Ohne Lagerarbeiter macht das der Spieler.

Die Mitarbeiter sind upgradebar wie alle anderen (Lauftempo, Tragekapazität).

### Regeln, damit es Spaß macht

- **Einführung:** Auf Level 1 gibt es noch keinen Einkauf. Ab Level 2 zeigt ein pulsierender Pfeil auf den Einkaufs-PC, die erste Bestellung ist bewusst einfach und billig.
- **Nie blockiert:** Sind Lager und Stationen leer und der Spieler hat kein Geld, läuft eine langsame Notration (z. B. ein Burger alle 10 Sekunden), sodass er sich immer herausarbeiten kann.
- **Keine Strafen:** Zutaten verderben nicht, Lieferungen kann man nicht verpassen, es gibt keinen Zeitdruck beim Bestellen.
- **Auto-Nachbestellung (Upgrade):** Pro Zutat lässt sich ein Mindestbestand festlegen, bei dessen Unterschreiten automatisch nachbestellt wird. So wird der Einkauf nie zur Pflichtaufgabe. Wer will, bestellt weiterhin von Hand.
- **Wirtschaft:** Zutaten kosten ca. 30 bis 40 % des fairen Verkaufspreises (Wert in `config.js`, siehe "Eigene Burger, Menü und Preise"). Mengenrabatt, bessere Lieferanten und das Zentrallager (Etappe 5) senken den Anteil.
- **Kernschleife bleibt schnell:** Einkauf und Lagerarbeit dürfen nie der Hauptgrund für Leerlauf sein. Wer gut plant, hat immer etwas zu tun, aber nie Stau.

### Ausbau pro Etappe

- **Van:** Ab Level 2 ein Einkaufs-Laptop und eine kleine Lagerkiste für zunächst 3 Zutaten (Patties, Brötchen, Kartoffeln). Ab Level 4 kommen Käse, Salat und Sauce dazu. Ein Kurier auf dem Roller stellt Lieferungen neben dem Van ab. Der Auffüller (Level 3) holt aus der Kiste.
- **Bude:** Eigener Lagerraum mit Regalen und eine Lieferzone an der Straße. Der Lieferant kommt mit einem Kleintransporter. Der Lagerarbeiter ist anheuerbar, die Zutatenauswahl wächst (Salat, Käse, Getränke, Saucen). Mengenrabatt für große Pakete.
- **Restaurant mit Drive-in:** Laderampe hinten am Gebäude, großer Lagerraum mit Kühlraum (mehr Kapazität). Lieferwagen und später LKW. Die Auto-Nachbestellung wird freigeschaltet, ein zweiter Lagerarbeiter ist möglich.
- **Filialen:** Jede Filiale hat ein eigenes Lager. Der Manager bestellt automatisch nach (Regel: Auto-Nachbestellung). Passives Einkommen und Offline-Einnahmen sind **netto nach Zutatenkosten**, ein Lagerbestand wird offline nicht simuliert.
- **Flagship:** Zentrallager mit Einkaufsrabatt für alle Standorte (z. B. 10 %).

## Eigene Burger, Menü und Preise

Der Spieler entwirft eigene Burger aus den Zutaten, die er im Lager hat, stellt daraus sein Menü zusammen und legt die Preise selbst fest. Die Kunden wählen selbst, was sie bestellen, und kaufen je nach Geschmack, Preis und Kundentyp. Wer clever kombiniert und die Preise gut trifft, verdient mehr. Wer es übertreibt, merkt es sofort an den Reaktionen der Kunden.

### Burger-Editor

- **Freischaltung:** Van Level 4. Davor gibt es nur den festen "Klassiker". Er bleibt immer auf der Karte und kann nicht gelöscht werden (Rückfallebene, falls Zutaten fehlen oder der Spieler nichts ändern will).
- **Bedienung:** Der Editor öffnet sich an der **Menütafel** im Laden (wie beim Einkaufs-PC, sobald der Spieler davorsteht). Zutaten sind große Kacheln (mindestens 48 px), Antippen legt eine Schicht oben auf den Burger, Antippen einer Schicht entfernt sie, Umsortieren per Ziehen oder mit Pfeilen, dazu ein "Rückgängig"-Knopf.
- **Live-Vorschau:** Der Burger wird als 2,5D-Stapel gezeigt. Die Schichten fallen mit Overshoot aufeinander und der Stapel wackelt kurz nach.
- **Regeln:** Brötchen unten und oben kommen automatisch, mindestens eine Patty ist Pflicht, Dopplungen sind erlaubt (z. B. Doppel-Patty). Die maximale Schichtzahl wächst mit der Etappe (Van 5, Bude 7, Restaurant 9, Werte in `config.js`).
- **Name:** bis zu 16 Zeichen mit automatischem Vorschlag (z. B. "Doppel-Käse"), wird nur als Text ausgegeben. Der Burger erscheint mit Bild und Namen auf der Menütafel und auf den Verpackungen.
- **Anzeige im Editor:** Zutatenkosten, Zubereitungszeit, Geschmack (0 bis 100), fairer Preis und wie lange der Lagerbestand für diesen Burger reicht.

### Geschmack

- Jede Zutat hat einen Grundgeschmack und eine Qualität. Kombinationen geben einen Bonus (z. B. Speck und Käse, Salat und Tomate) oder einen Malus (z. B. zu viel Sauce). Die Regeln sind klein, leicht verständlich und als Daten in `menu.js` bzw. `config.js` abgelegt.
- Der Editor zeigt Hinweise wie "Passt gut: Speck + Käse" oder "Zu viel Sauce". Es gibt keine versteckten Strafen.
- Mehr Schichten sind nicht automatisch besser: Der Geschmack hat eine Sättigung, ein ausgewogener Burger schlägt einen Haufen Zutaten.

### Menü

- **Menüplätze:** Burger (Start 2, später bis 8), dazu Beilagen, Getränke und Desserts als feste Artikel mit einstellbaren Preisen. Weitere Plätze schalten die Etappen frei.
- **Menütafel:** Eine Kreidetafel an der Wand (2,5D-Objekt) zeigt die Karte mit Bild, Name und Preis.
- **Ausverkauft:** Fehlt eine Zutat, wird der Burger auf der Tafel grau ("Ausverkauft") und die Kunden wählen etwas anderes. Es gibt keine Strafe.
- **Kombi-Angebot:** Burger, Beilage und Getränk als Menü mit einstellbarem Kombi-Rabatt (0 bis 20 %).
- **Statistik:** Pro Artikel verkaufte Menge, Umsatz, Gewinn und eine Krone für den Bestseller.
- **Rezepte und Karten:** Die Rezepte gelten für alle Standorte. Karte und Preise werden pro Standort eingestellt, weil die Kundschaft unterschiedlich ist.

### Zubereitung

- Im Van setzt der Grill den Burger automatisch fertig zusammen.
- Ab der Bude gibt es einen **Montage-Tisch**: Die Patty kommt vom Grill, die übrigen Zutaten aus dem Lager. Je mehr Schichten, desto länger dauert die Montage. Köche können sie übernehmen, ohne Koch macht es der Spieler (doppelt so schnell).
- So haben Premium-Burger einen Preis: höhere Einnahmen, aber mehr Zutatenkosten und mehr Zeit.

### Preise

- **Voreinstellung "Auto":** Jeder Artikel hat zu Beginn den fairen Preis. Der Spieler muss sich nicht kümmern. Sobald er einen Preis ändert, ist dieser Artikel manuell, und ein Knopf "Fairer Preis" stellt ihn zurück.
- **Fairer Preis:** Zutatenkosten geteilt durch ca. 0,35, angepasst an Geschmack (ein guter Burger darf mehr kosten) und Standort (z. B. Flughafen teurer). Meilensteine erhöhen den fairen Preis, statt ihn festzusetzen.
- **Preisregler:** Große Stufen-Buttons oder ein Schieberegler mit Farbskala. Dazu eine Live-Vorschau mit erwarteter Kaufquote, Gewinn pro Burger und geschätztem Gewinn pro Minute. Der Spieler lernt durch Ausprobieren.

| Zone | Preis im Vergleich zum fairen Preis | Wirkung |
|------|-------------------------------------|---------|
| Schnäppchen | bis ca. 70 % | Fast alle kaufen, der Ruf steigt schneller, mehr Andrang und längere Schlange, aber wenig Gewinn |
| Fair | ca. 70 bis 130 % | Ca. 90 bis 100 % der Kunden kaufen, der Ruf steigt langsam |
| Teuer | ca. 130 bis 180 % | Sparfüchse gehen, Kaufquote ca. 40 bis 70 %, mehr Gewinn pro Burger |
| Wucher | über ca. 180 % | Weniger als 20 % kaufen (nur Gönner und Touristen), Wutwolken über den Köpfen, der Ruf sinkt langsam |

Die Grenzen und Quoten sind Startwerte in `config.js`. Wichtig ist die Form: Der höchste Gewinn pro Minute liegt meist im oberen fairen bis unteren teuren Bereich (ca. 110 bis 150 %) und hängt vom Kundenmix ab. Wucher lohnt sich nur bei den richtigen Kunden, es gibt also nie einen Preis, der immer gewinnt.

### Kunden

- **Kundentypen:** Sparfuchs (sehr preissensitiv), Normalo, Feinschmecker (achtet auf Geschmack und zahlt dafür mehr), Gönner (kaum preissensitiv) und Tourist (kennt den fairen Preis nicht, vor allem an Flughafen und Strandpromenade). Die Mischung hängt vom Standort ab.
- **Wahl:** Jeder Kunde hat Vorlieben (z. B. mag Käse, will etwas Scharfes, möchte einen Doppelburger) und wählt von der Karte den Burger mit der besten Mischung aus Vorliebe, Geschmack und Preis. Passt nichts, geht er ohne Kauf.
- **Feedback:** Die Sprechblase zeigt den gewählten Burger als Mini-Bild. Kauft jemand nicht, zeigt ein Icon den Grund (zu teuer, schmeckt nicht, ausverkauft). So weiß der Spieler, was er ändern kann. Die Reaktionen sind animiert: Herz, Daumen hoch, Stirnrunzeln, Wutwolke, Kunde dreht ab.
- **Ruf:** Faire Preise und guter Geschmack steigern den Ruf (Herz-Leiste, gilt pro Standort), Wucher senkt ihn langsam. Er erholt sich, sobald die Preise wieder passen. Es gibt kein Game Over, mindestens ein Herz bleibt immer.
- **Passives Einkommen:** Für Standorte mit Manager wird der erwartete Gewinn pro Minute mit derselben Nachfragekurve aus Karte und Preisen berechnet. Wucherpreise bringen offline deshalb nicht mehr.

### Zutaten je Etappe

- **Van:** Patty, Brötchen, Käse, Salat, Sauce.
- **Bude:** zusätzlich Tomate, Zwiebel, Gurke, Speck.
- **Restaurant:** zusätzlich Spiegelei, Jalapeño, Avocado, Pilze und eine Premium-Patty.
- **Filialen:** je Standort eine Spezialzutat (z. B. Strandpromenade: Ananas, Stadion: Chili-Käsesauce, Flughafen: Trüffelsauce), die nur dort eingekauft werden kann. Rezepte mit einer Spezialzutat stehen deshalb nur an diesem Standort zur Verfügung, alle anderen Rezepte gelten überall.

### Achievements dazu

Z. B. "Erster eigener Burger", "Bestseller: 100 verkauft", "Gourmet" (Burger mit Geschmack 90 oder mehr) und "Der Wucherer" (einen Burger zu einem Wucherpreis an einen Gönner verkauft).

## Progression (vom Burger-Van zum Burger-Imperium)

Es gibt nur **eine Marke**: das Burger-Restaurant des Spielers, das seinen Namen trägt. Es wächst in fünf Etappen.

**Level:** Jeder Standort hat ein Level. Es steigt, wenn der Spieler das nächste Ausbau-Paket kauft (neue Station, Mitarbeiter, Erweiterung). Was ein Level freischaltet, steht als Daten in `stages.js`.

**Umzug:** Etappe 1 bis 3 lösen einander ab. Der Spieler zieht um, der alte Standort läuft nicht weiter. Das Restaurant aus Etappe 3 bleibt als Stammhaus. Der Van wird nicht verkauft, sondern in die Garage gestellt (siehe Etappe 4, Event-Truck).

### Überblick der Etappen

| Etappe | Ort | Kernidee | Voraussetzung | Kosten |
|--------|-----|----------|---------------|--------|
| 1 | **Burger-Van** auf dem Parkplatz eines Supermarkts | Winzig starten, alles selbst machen | - (Start) | - |
| 2 | **Eigene Burgerbude** (wird gekauft, nicht gemietet) | Erste feste Räume, mehr Mitarbeiter | Van Level 5 | ca. 15.000 Münzen |
| 3 | **Restaurant mit Drive-in** | Großer Laden, Innenraum und Autoschlange | Bude Level 8 | ca. 250.000 Münzen |
| 4 | **Expansion: Filialen** | Kette aufbauen, Manager einsetzen | Restaurant Level 10 | ab ca. 2 Mio. Münzen für die erste Filiale |
| 5 | **Flagship** | Endgame, Sterne, Franchise | mind. 4 Filialen auf Level 8 | ca. 500 Mio. Münzen |

Beim Aufstieg gibt es immer eine kurze Cutscene (Van wird in die Garage gefahren, Bude wird gebaut, Schild wird enthüllt, Konfetti) und der Name des Restaurants wird groß eingeblendet. Alle Zahlen sind Startwerte für das Balancing in `config.js` und `stages.js`.

### Etappe 1: Burger-Van (Level 1 bis 5)

- **Map:** Supermarkt-Parkplatz mit Einkaufswagen, Parkbuchten, Supermarkt im Hintergrund. Der Van steht am Rand, der Spieler arbeitet im Inneren (Mini-Küche, Ausgabefenster).
- **Start:** Nur ein kleiner Grill. Der Spieler brät, kassiert und gibt am Fenster aus. Kunden sind Supermarktbesucher, die zu Fuß vorbeikommen.
- **Upgrades im Van:** Grill (schneller, größer), Fritteuse, Getränkekühlschrank, Ausgabefenster (mehr Kunden gleichzeitig), Van-Tuning (Lackierung, Lichterkette, Markise, Sonnenschirme mit Stehtischen davor).
- **Level 2:** Einkaufs-Laptop und kleine Lagerkiste (siehe "Einkauf, Lieferant und Lager").
- **Level 3:** Erster Helfer (Auffüller) im Van. Er holt Zutaten aus der Lagerkiste an die Stationen.
- **Level 4:** Menütafel und Burger-Editor, die Lagerkiste bekommt Käse, Salat und Sauce.
- **Level 5:** Maximalstufe, der Umzug in eine eigene Bude wird freigeschaltet.
- **Kundenfluss:** steigt mit dem Ruf des Vans, angezeigt als Herz-Leiste am Schild. Geschmack und Preise beeinflussen den Ruf (siehe "Eigene Burger, Menü und Preise"). (Sterne sind für das Endgame reserviert, siehe Etappe 5.)

### Etappe 2: Eigene Burgerbude (Level 1 bis 8)

- **Kauf, nicht Miete:** Der Spieler kauft die Bude einmalig. Richtwert: Der Preis ist nach ca. 10 bis 15 Minuten aktiver Spielzeit im Van erreichbar, damit sich der Aufstieg wie ein Meilenstein anfühlt, aber nicht zäh wird.
- **Map:** Kleine Bude an einer Straßenecke mit Verkaufstresen, kleiner Küche, ein paar Stehtischen draußen, Mülleimern, Straße und Gehweg.
- **Stationen:** zwei Grills, ein Montage-Tisch, Fritteuse, Getränkestation, Kasse, später Dessert-Station und Saucen-Bar.
- **Mitarbeiter:** Koch, Kassierer, Auffüller. Der Spieler kann weiter überall mithelfen.
- **Extras:** Sitzplätze draußen (mehr Kunden bleiben), Werbeaufsteller, Beleuchtung, erste Verpackungen mit dem Namen.
- **Level 8:** Maximalstufe, der Umzug in ein richtiges Restaurant wird freigeschaltet.

### Etappe 3: Restaurant mit Drive-in (Level 1 bis 10)

- **Map:** Großes Gebäude mit Innenraum (Küche, Tresen, Sitzbereich) und Parkplatz. Der Drive-in-Bereich hat eine eigene Fahrspur, Bestellsäule und Ausgabefenster. Autos reihen sich in einer Schlange ein.
- **Zwei Kundenströme:** drinnen und im Auto. Der Spieler entscheidet, wo er mithilft.
- **Stationen:** drei Grills, zwei Montage-Tische, zwei Fritteusen, Getränkebar, Dessert- und Eisstation, Salatbar, zwei Kassen plus Drive-in-Fenster.
- **Mitarbeiter:** Köche, Kassierer, Drive-in-Mitarbeiter, Auffüller, Reinigungskraft, später Lieferfahrer mit Roller.
- **Kunden:** bestellen Menüs und Kombis, Familien, Geschäftsleute, Stammkunden mit Persönlichkeit.
- **Level 10:** Maximalstufe, die Expansion wird freigeschaltet.

### Etappe 4: Expansion (Filialen)

Der Spieler eröffnet weitere Filialen seiner Marke. Eine Weltkarte zeigt die möglichen Standorte. Jeder hat eine eigene Umgebung (Map), eigene Kundschaft und eine eigene Spezialität, aber dieselbe Marke: Name, Schild und Farbwelt des Spielers bleiben gleich. Der Standort steht als kleines Zusatzschild darunter (z. B. "Stadion"), damit das 20-Zeichen-Schild nicht überläuft.

1. Innenstadt (viele Geschäftsleute, Mittagsansturm)
2. Autobahnraststätte (Autoschlangen, Nachtbetrieb)
3. Einkaufszentrum (Food-Court, Familien)
4. Strandpromenade (Sommer-Events, Eis und Shakes)
5. Universität (Studenten, Schnäppchen-Menüs)
6. Bahnhof (Pendler, schnelle Bestellungen)
7. Stadion (Spieltag-Events, riesige Schlangen)
8. Flughafen (internationale Kunden, hohe Preise)

Regeln:
- Die Filialen werden in dieser Reihenfolge eröffnet. Die erste kostet ca. 2 Mio. Münzen, jede weitere ca. das 2,5-Fache der vorherigen (Faktor in `config.js`).
- Jede Filiale hat Level 1 bis 8 mit eigenen Upgrades, vereinfachte Version von Etappe 3.
- **Manager:** Pro Standort (Stammhaus und Filialen) kann ein Manager angeheuert werden. Dann läuft der Standort im Hintergrund weiter und liefert passives Einkommen (ca. 20 bis 40 % der aktiven Rate, netto nach Zutatenkosten). Der Manager übernimmt auch den Einkauf per Auto-Nachbestellung.
- Der Spieler wechselt jederzeit zwischen seinen Standorten und arbeitet in einem selbst. Dort bekommt er den Aktiv-Bonus (volle Rate plus Mithelf-Bonus).
- Auf der Weltkarte zeigen gesperrte Standorte ein Schloss, die Bedingung und einen Fortschrittsbalken ("Noch 12.300 Münzen").
- **Event-Truck (optional):** Der Van aus der Garage kann für Sonderevents (Stadtfest, Konzert) eingesetzt werden.

### Etappe 5: Flagship und Endgame

- **Flagship-Restaurant:** Ein mehrstöckiges Burger-Hochhaus mit allen Stationen, Dachterrasse und eigener Skyline-Szene.
- **Sterne:** Das Stammhaus auf Level 10 und jede Filiale sowie das Flagship auf Maximallevel geben je einen Stern. Sterne geben globale Boni (z. B. +5 % Einnahmen je Stern).
- **Franchise (Prestige, optional):** Sobald das Flagship eröffnet ist, kann der Spieler alles zurücksetzen und erhält dauerhafte Franchise-Punkte (schnellere Mitarbeiter, billigere Upgrades, neue Deko, besondere Van-Lackierungen). Sterne und Achievements bleiben erhalten.
- **Achievements:** z. B. "Erster Burger", "Eigene Bude", "Erster Drive-in-Kunde", "Erste Million", "Alle Filialen eröffnet".

### Kunden, Events, Wirtschaft (für alle Etappen)

- Kunden haben kleine Persönlichkeiten (Aussehen, Geduld, Trinkgeld, Kundentyp mit eigenem Preisempfinden) und bestellen später Kombis.
- Stoßzeiten als Event: kurz mehr Kunden, höherer Verdienst. Pro Etappe eigene Events (Van: Supermarkt-Rabattaktion, Bude: Feierabend-Ansturm, Restaurant: Familienwochenende und Drive-in-Stau, Filialen: z. B. Spieltag im Stadion, Sommerwelle an der Strandpromenade).
- Meilensteine schalten Boni frei (z. B. fairer Preis +10 %, also mehr Spielraum bei den Preisen).
- Kosten steigen exponentiell (Faktor ca. 1,4 bis 1,7 pro Stufe), Einnahmen wachsen ähnlich. Jede neue Etappe bringt bewusst einen großen Sprung im Basis-Einkommen, damit sich der Aufstieg lohnt.
- Währung sind Münzen (Münz-Icon, kein Dollarzeichen).
- Zahlenformat in deutscher Schreibweise mit Abkürzungen (1,2K, 3,4M, 5,6B), ausgeschrieben mit Punkt als Tausendertrenner (12.300).
- Alle Balancing-Werte (Kosten, Level-Anforderungen, Faktoren) stehen zentral in `config.js` und in den reinen Datendateien `stages.js` und `locations.js`, damit sich das Balancing leicht ändern lässt.

## Motivation und Psychologie (ethisch)

Setze diese Mechaniken ein: kurze Erfolgsmomente alle paar Sekunden, immer ein sichtbares nächstes Ziel (Fortschrittsbalken), Meilensteine, gelegentliche Überraschungs-Events, Juice (Münz-Popups, Partikel, leichter Screen-Shake, Sounds).

Verzichte auf Dark Patterns: keine Echtgeld-Abkürzungen, kein künstlicher Verlustdruck, keine Login-Zwänge, keine Werbung.

## Art Direction (Look wie Monkey Mart: 2,5D, knallig und cartoonig)

- **Stil:** 2,5D aus fester Schrägperspektive (Blick von schräg oben, wie bei Monkey Mart). Es ist keine echte 3D-Engine und keine strenge Isometrie: Alles wird mit 2D-Canvas gezeichnet, aber Objekte haben sichtbare Tiefe. Dicke weiche Formen, abgerundete Ecken, keine feinen Details. Alles wirkt wie Spielzeug.
- **Tiefe:** Stationen, Tresen, Regale, Kisten, Autos, Wände und Gebäude sind Quader mit drei sichtbaren Flächen: Oberseite (hell), Vorderseite (Grundfarbe) und Seitenfläche (dunkel). Die Tiefe beträgt je nach Objekt ca. 12 bis 30 px. Weiche Schlagschatten liegen als Ellipse bzw. Parallelogramm auf dem Boden.
- **Wände:** Rückwand und Seitenwände sind sichtbar, die vordere Wand ist weggeschnitten oder halbtransparent (Aufschnitt-Ansicht wie bei einem Puppenhaus), damit der Spieler nie verdeckt wird.
- **Farben:** stark gesättigt, hoher Kontrast, wenige Töne pro Objekt (Oberseite, Grundfarbe, dunklere Seite, dazu ein heller Highlight-Streifen). Keine Verläufe außer ganz dezent.
- **Palette** (einmal in `config.js` definieren und für UI/CSS als CSS-Variablen spiegeln, damit sie leicht änderbar ist):
  - `--boden: #7ED957` (Wiese/Außenbereich)
  - `--boden-innen: #FFE8A3` (Fliesen im Laden)
  - `--asphalt: #7A8599` (Parkplatz, Straße, Drive-in-Spur)
  - `--rot: #FF3B30`, `--gelb: #FFD60A`, `--orange: #FF9500`
  - `--tuerkis: #00C7BE`, `--blau: #1E90FF`, `--lila: #AF52DE`, `--gruen: #34C759`
  - `--braun-patty: #8B4513`, `--weiss: #FFFFFF`
  - `--ui-dunkel: #2B2D42` (Text und Outlines)
- **Outlines:** dicke dunkle Konturen (3 bis 4 px) um Figuren, Stationen und Buttons, dazu ein weicher Schlagschatten unter jedem Objekt (flache Ellipse).
- **Figur:** Kassierer mit großem Kopf, kleinem Körper, roter Mütze und gelber Schürze. Figuren und Kunden stehen aufrecht auf dem Boden (wie Aufsteller) und werfen einen Schatten. Leichtes Squash-and-Stretch beim Laufen, Hüpfen beim Einsammeln.
- **Stationen:** jede Station hat eine eigene Leitfarbe (Grill rot, Fritteuse gelb, Getränke türkis, Dessert lila, Kasse blau, Einkaufs-PC grün, Lager und Lieferzone orange, weitere Stationen in den übrigen Palettenfarben). Der Lieferwagen ist knallig türkis-orange, ohne Anlehnung an echte Paketdienste und einen pulsierenden Pfeil bzw. Kreis am Boden, wo der Spieler stehen soll.
- **Kunden:** bunte, einfache Kugelfiguren mit Gesicht, jeder in einer anderen knalligen Farbe, dazu Sprechblase mit Bestell-Icon.
- **UI:** große, runde, glänzende Buttons mit Outline. Grün für "kaufen möglich", Grau für "zu teuer", Schloss nur für "noch nicht freigeschaltet". Geld-Anzeige oben mit Münz-Icon. Schrift: fett und abgerundet, z. B. "Fredoka" oder "Baloo 2", lokal mitgeliefert (woff2 im Projektordner, nicht von Google-Servern geladen, wegen DSGVO und Offline-Betrieb). Fallback: `'Trebuchet MS', system-ui, sans-serif`.
- **Juice** (Details im Abschnitt "Animation und Feinschliff"): Münzen fliegen zur Geld-Anzeige, "+12"-Popups mit Münz-Icon hüpfen hoch, Konfetti bei Meilensteinen, neue Stationen "poppen" mit Overshoot-Animation (Scale 0 → 1.2 → 1) auf.
- **Sound:** Effekte per Web Audio API erzeugen (keine Audiodateien nötig), Ton startet erst nach der ersten Eingabe des Spielers, Stumm-Schalter im Menü.
- **Umsetzung:** Grafik per Canvas-Formen und Pfaden selbst zeichnen (keine fremden Bild-Assets, keine Kopien von Monkey Mart oder echten Ketten), in eigener Render-Schicht, damit Sprites später austauschbar sind. In `render.js` gibt es dafür Hilfsfunktionen, z. B. `drawBox(x, y, breite, hoehe, tiefe, farben)` für Quader mit drei Flächen, `drawShadow(...)` und `drawCharacter(...)`.

## Animation und Feinschliff (hoher Anspruch: alles soll sich weich und flüssig anfühlen)

Grundsatz: Nichts springt, alles bewegt sich. Jede Zustandsänderung (Erscheinen, Verschwinden, Zahl ändert sich, Button wird gedrückt, Objekt wird aufgenommen) wird animiert, meistens in 120 bis 300 ms und mit Easing. Dieser Abschnitt hat denselben Rang wie Spielmechanik und Look.

### Technik der Bewegung

- Logik mit festem Zeitschritt (z. B. 60 Hz) plus **Render-Interpolation** zwischen letztem und aktuellem Zustand, damit alles auch auf 120- und 144-Hz-Displays und bei schwankender Framezeit flüssig aussieht. Nach einem Tab-Wechsel wird die Zeitdifferenz begrenzt (max. 50 ms pro Frame).
- Scharfes Bild auf allen Displays: Canvas mit `devicePixelRatio` (maximal 2), Resize ohne Flackern.
- Zentrales Animationssystem in `anim.js`: Tweens und Sequenzen (Timelines) mit Easing-Funktionen (easeOutCubic, easeInOutCubic, easeOutBack für Overshoot, easeOutElastic sparsam) sowie Feder-Animationen (Springs) für Kamera und UI. Alle Dauern und Kurven stehen in `config.js`.
- Objekt-Pooling für Partikel, Münzen und Popups, damit es keine Ruckler durch Garbage Collection gibt. Obergrenzen (z. B. 300 Partikel am PC, 150 am Handy).
- DOM-UI wird nur über `transform` und `opacity` animiert (keine Layout-Neuberechnung pro Frame).

### Figur und Bewegung

- Weiches Beschleunigen und Abbremsen (ca. 80 ms bis zum Höchsttempo, ca. 100 ms bis zum Stillstand). Die Blickrichtung dreht sich weich mit.
- Tastatur und Joystick fühlen sich gleich an: Der Joystick ist analog mit kleiner Totzone, die Geschwindigkeit hängt vom Ausschlag ab.
- Laufanimation: Wippen, leichtes Squash-and-Stretch, Neigung in Laufrichtung, kleine Staubwölkchen beim Losrennen und Bremsen. Im Stand eine Idle-Animation (Atmen, gelegentliches Blinzeln).
- Tragen: Gestapelte Burger und Kisten wackeln mit leichter Verzögerung (Follow-Through) und federn beim Aufnehmen und Abgeben.
- Aufnehmen und Abgeben: Items fliegen in einem kleinen Bogen (keine gerade Linie) zur Figur oder Station, nacheinander mit kurzem Versatz (ca. 40 bis 60 ms).
- Interaktionszonen am Boden pulsieren sanft, ein Füllring zeigt den Fortschritt.

### Kunden, Mitarbeiter und Lieferant

- Bewegung entlang von Wegpunkten mit weichen Kurven, Kunden weichen einander aus (einfaches Steering, kein Übereinanderlaufen), die Schlange rückt nahtlos nach.
- Reaktionen der Kunden: Daumen hoch, Herz, ungeduldiges Wippen, Sprechblase poppt auf. Mehrere Idle-Varianten, damit nicht alle gleich aussehen.
- Mitarbeiter laufen wie die Figur und haben Arbeitsanimationen (Braten mit wackelnder Pfanne und Dampf, Kasse tippen, Kisten tragen).
- Lieferant: Der Lieferwagen fährt mit Federung ein, bremst weich, die Tür öffnet sich, die Kisten hüpfen heraus.

### Stationen und Objekte

- Idle-Animationen: Der Grill zischt (Dampfpartikel, leichtes Flackern), die Fritteuse blubbert, der Getränkeautomat blinkt, die Kassenlade schnellt mit "Ding" auf.
- Produktion ist sichtbar: Patties erscheinen mit Pop und landen mit Squash. Ein Fortschrittsring zeigt, wann etwas fertig ist.
- Kauf und Upgrade: Neue Stationen poppen mit Overshoot ein (Scale 0 → 1.2 → 1), dazu Staubwolke und Konfetti. Die Kamera schwenkt sanft hin (ca. 400 bis 600 ms) und wieder zurück zur Figur. Upgrade-Stufen zeigen einen Glanz-Sweep über das Objekt.

### UI

- Menüs skalieren und gleiten mit Overshoot ein (200 bis 250 ms) und blenden schneller aus (ca. 150 ms). Buttons reagieren auf Drücken (Scale ca. 0,95) und federn zurück. "Kaufen möglich" pulsiert leicht, ein zu teurer Button wackelt kurz beim Antippen.
- Zahlen: Die Geld-Anzeige zählt mit Easing hoch (300 bis 500 ms) und poppt bei jeder Änderung. Fortschrittsbalken füllen sich animiert und haben einen Glanzstreifen.
- Münzen fliegen in Bögen zur Anzeige, die Anzeige pulst bei jedem Eintreffen, die Töne steigen in der Tonhöhe an (Münz-Kette).
- "+12"-Popups steigen auf, skalieren kurz und blenden aus (ca. 700 ms).
- Meilenstein: Konfetti, ein Banner schwingt ein, kurzer Zeitlupen-Moment (ca. 0,3 s).

### Etappen-Übergänge

- Nie harte Schnitte: weiche Kamerafahrt oder Überblendung in Markenfarbe (600 bis 900 ms), bei der Weltkarte ein Zoom-Übergang.
- Beispiel Van zu Bude: Der Van fährt mit Federung weg in die Garage, die Bude baut sich aus Einzelteilen auf, die mit Overshoot einfallen, das Schild wird mit einem Glanz enthüllt und der Name erscheint groß.
- Cutscenes sind nach einer Sekunde per Tippen überspringbar und dauern höchstens 6 Sekunden.

### Kamera

- Folgt der Figur mit Feder-Dämpfung (leichte Verzögerung, kein Ruckeln) und einem kleinen Vorausblick in Laufrichtung, begrenzt auf die Map.
- Bei Meilensteinen ein dezentes Zoom-Pulsieren. Screen-Shake ist leicht, kurz und abschaltbar.

### Sound zur Animation

- Jede wichtige Animation hat einen passenden Ton (Pop, Münze, Zischen, Ding). Lautstärke und Tonhöhe variieren leicht, damit sich nichts abgenutzt anhört. Optional eine sanfte generierte Musikschleife mit eigenem Schalter.
- Ein Startbildschirm "Tippen zum Starten" lädt alles vor und schaltet den Ton frei.

### Einstellungen und Barrierefreiheit

- Schalter "Bewegung reduzieren" (standardmäßig an, wenn `prefers-reduced-motion` gesetzt ist): kein Screen-Shake, weniger Partikel, kürzere Übergänge.
- Fällt die Bildrate unter ca. 50 FPS, reduziert das Spiel automatisch Partikel und Schatten-Qualität.

### Qualitätsregeln

- Konstant 60 FPS auf einem Mittelklasse-Handy, durchschnittliche Framezeit unter ca. 12 ms. Keine Ruckler durch Garbage Collection, nachladende Bilder oder Schriften (alles vor dem Start laden, Ladebalken anzeigen).
- Positionen, Skalierung, Transparenz und Zahlen werden immer interpoliert, nie hart gesetzt.
- Animationen blockieren nie die Steuerung. Nur Cutscenes unterbrechen sie, und die sind überspringbar.
- Der Effekt-Reichtum darf die Lesbarkeit nie stören (Obergrenzen für Münzen und Partikel).
- Debug-Overlay mit FPS und Framezeit (Taste F3 am PC, Dreifach-Tipp oben rechts am Handy), das sich in der Release-Fassung abschalten lässt.
- Nach jeder Etappe gibt es einen Feinschliff-Durchgang: Alles auf Ruckler, harte Sprünge, fehlende Übergänge und fehlende Sounds prüfen.

## Steuerung

- PC: WASD und Pfeiltasten.
- Handy: virtueller Joystick unten links (Pointer Events), nur auf Touch-Geräten sichtbar.
- Einsammeln und Abgeben passiert automatisch, sobald der Spieler an einer Station steht. Keine zusätzlichen Aktions-Buttons.
- Upgrade-Buttons und Menüs (auch das Einkaufsmenü am PC) mindestens 48 px hoch, gut mit Fingern bedienbar.
- Responsives Layout, Hoch- und Querformat, Canvas skaliert sauber.

## Technik

- Reines HTML, CSS und JavaScript (ES-Module), HTML5 Canvas, keine Frameworks, damit es leicht deploybar ist. Hinweis: ES-Module laufen nicht per Doppelklick auf `index.html` (`file://`). Die README muss deshalb den Start über einen lokalen Server erklären, z. B. `python3 -m http.server`.
- Dateistruktur: `index.html`, `style.css`, `src/` mit `game.js` (Loop), `player.js`, `stations.js`, `customers.js`, `workers.js`, `supply.js` (Zutaten, Einkauf, Lieferungen, Lager), `menu.js` (Rezepte, Geschmack, Karte, Preise, Nachfrage), `editor.js` (Burger-Editor und Preis-UI), `stages.js` (Etappen: Van, Bude, Restaurant, Filialen, Flagship; nur Daten), `locations.js` (Standorte der Expansion; nur Daten), `worldmap.js`, `ui.js`, `render.js`, `anim.js` (Tweens, Easing, Springs, Partikel-Pool), `audio.js`, `save.js`, `config.js`.
- Alle Balancing-Zahlen zentral in `config.js` sowie den Datendateien `stages.js` und `locations.js`, damit sie leicht anpassbar sind.
- Fixed-Timestep-Gameloop mit `requestAnimationFrame` und Render-Interpolation (siehe "Animation und Feinschliff").
- 2,5D-Technik: Spielfeld und Logik bleiben 2D (x, y auf dem Boden). Gezeichnet wird mit Y-Sortierung (weiter unten liegende Objekte werden später gezeichnet und verdecken weiter oben liegende). Kollision und Interaktionszonen nutzen nur die Grundfläche (Fußabdruck) eines Objekts, nicht seine gezeichnete Höhe. Bewegung in alle Richtungen mit normalisierter Diagonale.
- Performance: Statische Teile (Boden, Wände, Gebäude, Stationen im Ruhezustand) werden einmal in Offscreen-Canvas vorgerendert und nur neu gezeichnet, wenn sich etwas ändert. Die Kamera folgt der Figur sanft und bleibt innerhalb der Map.
- Autosave alle 5 Sekunden und beim Schließen in localStorage. Gespeichert werden: Name, Geld, aktuelle Etappe und Level je Standort, Upgrades, Mitarbeiter, Manager, Lagerbestand und offene Lieferungen je Standort, Auto-Nachbestell-Einstellungen, eigene Rezepte, Karte und Preise je Standort, Verkaufsstatistik, freigeschaltete Filialen, Sterne, Franchise-Punkte, Achievements, Einstellungen (Ton, Bewegung reduzieren, Grafikqualität) und ein Zeitstempel für die Offline-Berechnung. Das Save-Format bekommt eine Versionsnummer.
- Offline-Einnahmen gibt es nur für Standorte mit Manager, gedeckelt auf maximal 2 Stunden (einstellbar in `config.js`).
- Sauberer, kommentierter Code. Keine externen Bild- oder Audio-Assets nötig, die Grafik ist komplett selbst gezeichnet (siehe Art Direction).

## Vorgehen

1. Schlage zuerst kurz einen Plan mit Dateistruktur und Meilensteinen vor und fang dann direkt an, ohne auf mich zu warten.
2. Baue inkrementell:
   1. Render-Grundlage (2,5D-Quader, Schatten, Y-Sortierung), Animationssystem (Tweens, Easing, Partikel-Pool, Render-Interpolation), Startbildschirm, Van auf dem Parkplatz, Schild mit Namenseingabe, Spielerbewegung
   2. Grill, Ausgabefenster, Kasse, Kundenschlange
   3. Geld, Upgrade-Menü und Autosave
   4. Weitere Stationen
   5. Mitarbeiter und Mithelfen
   6. Einkauf und Lager: Einkaufs-PC, Lieferant, Lieferzone, Lager, Auffüller holt aus dem Lager, Notration
   7. Burger-Editor, Menütafel, Geschmack, Preise, Kundentypen und Kundenwahl, Ruf (zuerst mit wenigen Zutaten im Van)
   8. Etappe 1 komplett: Level 1 bis 5 mit allen Van-Upgrades
   9. Etappe 2: Aufstieg zur gekauften Burgerbude (Cutscene, neue Map, neue Stationen, Montage-Tisch, Lagerarbeiter)
   10. Etappe 3: Restaurant mit Drive-in (Innenraum, Autoschlange, zwei Kundenströme, Laderampe, Auto-Nachbestellung)
   11. Etappe 4 und 5: Filialen mit Spezialzutaten, Weltkarte, Manager und passives Einkommen, Flagship, Zentrallager, Sterne, Franchise, Achievements
   12. Events, Juice, Sound, Feinschliff-Durchgang für Animationen und Übergänge, Balancing-Durchgang (besonders Preiskurve und Zutatenkosten)
3. Teste nach jedem Schritt im Browser (Desktop und Mobile-Emulation) und behebe Fehler selbst.
4. Am Ende: kurze `README.md` mit Start-Anleitung (lokaler Server, siehe Technik) und Hinweis, wo man das Balancing ändert.

## Abnahmekriterien

- Spätestens nach 20 Sekunden hat der Spieler sein erstes Upgrade gekauft oder kann es kaufen.
- Der Name erscheint auf dem Schild jedes Standorts und bleibt nach Reload erhalten.
- Voll spielbar mit Tastatur und per Touch.
- Mitarbeiter übernehmen Aufgaben. Arbeitet der Spieler selbst an einer Station, ist sie doppelt so schnell wie mit dem Mitarbeiter allein.
- Ab Van-Level 2 bestellt der Spieler Zutaten am Einkaufs-PC, ein Lieferant liefert sie in die Lieferzone, sie kommen ins Lager und werden vom Auffüller (oder vom Spieler, wenn keiner da ist) an die Stationen gebracht. Mit Lagerarbeiter geht auch das Einräumen automatisch.
- Ab Van-Level 4 kann der Spieler eigene Burger bauen (Zutaten, Reihenfolge, Name), sie auf die Karte setzen und Preise festlegen. Der Klassiker bleibt immer verfügbar.
- Kunden wählen selbst, was sie bestellen. Preise (Schnäppchen, fair, teuer, Wucher), Geschmack und Kundentyp ändern spürbar, ob sie kaufen, und der Spieler sieht den Grund (Icon in der Sprechblase). Es gibt keinen Preis, der immer am meisten Gewinn bringt, und der Ruf kann sich nach zu hohen Preisen wieder erholen.
- Ausverkaufte Burger werden auf der Karte grau und die Kunden weichen auf andere Burger aus.
- Das Spiel blockiert nie komplett (Notration), Zutaten verderben nicht, und die Auto-Nachbestellung nimmt dem Spieler den Einkauf ab.
- Der Spieler startet im Burger-Van auf einem Supermarkt-Parkplatz, zieht dann in eine gekaufte Bude, danach in ein Restaurant mit Drive-in und expandiert mit Filialen. Jeder Aufstieg hat eigene Map, Cutscene und eine sichtbare Bedingung mit Fortschrittsbalken.
- Manager sorgen für passives Einkommen an Standorten, in denen der Spieler gerade nicht ist, auch nach dem Neuladen (gedeckelte Offline-Einnahmen).
- Knalliger, cartoonartiger 2,5D-Look mit sichtbarer Tiefe gemäß Art Direction. Die Figur ist nie komplett verdeckt: Hohe Objekte vor ihr werden dort halbtransparent, sodass man sie nicht verliert.
- Alle Bewegungen und Übergänge sind weich (Easing, Interpolation), es gibt keine harten Sprünge bei Figur, Kamera, Kunden, UI und Zahlen.
- Figur, Kunden, Mitarbeiter, Stationen und Menüs haben die im Abschnitt "Animation und Feinschliff" beschriebenen Animationen.
- Etappen-Übergänge sind weiche, überspringbare Cutscenes (maximal 6 Sekunden).
- Stabile 60 FPS auf einem Mittelklasse-Handy, keine Konsolenfehler.

# RESTLICHT · Kartenvergleich

Die Weglänge ist die kürzeste Strecke im begehbaren Portalnetz. Ein Klick auf eine Karte öffnet den maßstäblichen Plan mit schaltbaren Ebenen. Die JSON-Datei enthält beide Analysen, Laufprotokoll, Sichtproben, Alternativwege und Suchsimulationen.

| Karte | Seed | Räume | Rohbau → möbliert | Abzweige | Zyklen | Sackgassen | Ersetzbare Kanten | GLBs | Lichtanker | Kollisionen |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [office-01](office-01.svg) · [Daten](office-01.json) | 387349 | 42 | 119.3 → 120.2 m | 6 | 2 | 8 | 22 % | 404 | 131 | 255 |
| [office-02](office-02.svg) · [Daten](office-02.json) | 387296 | 56 | 131.9 → 138.3 m | 7 | 3 | 7 | 71 % | 640 | 165 | 376 |
| [office-03](office-03.svg) · [Daten](office-03.json) | 387341 | 72 | 157.6 → 160.3 m | 9 | 4 | 9 | 33 % | 740 | 223 | 450 |
| [airport-01](airport-01.svg) · [Daten](airport-01.json) | 387332 | 72 | 259.5 → 265.1 m | 12 | 5 | 8 | 29 % | 526 | 289 | 429 |
| [airport-02](airport-02.svg) · [Daten](airport-02.json) | 387297 | 99 | 303.0 → 308.8 m | 16 | 7 | 13 | 63 % | 719 | 397 | 572 |
| [airport-03](airport-03.svg) · [Daten](airport-03.json) | 387340 | 120 | 376.4 → 379.6 m | 20 | 9 | 14 | 29 % | 870 | 481 | 712 |
| [tunnels-01](tunnels-01.svg) · [Daten](tunnels-01.json) | 387354 | 168 | 421.3 → 428.1 m | 20 | 10 | 13 | 15 % | 773 | 271 | 654 |
| [tunnels-02](tunnels-02.svg) · [Daten](tunnels-02.json) | 387339 | 224 | 510.7 → 518.7 m | 26 | 13 | 14 | 24 % | 1050 | 357 | 882 |
| [tunnels-03](tunnels-03.svg) · [Daten](tunnels-03.json) | 387295 | 285 | 616.8 → 624.7 m | 32 | 16 | 20 | 29 % | 1312 | 452 | 1129 |

## Objektrollen

Gezählt werden alle potenziell sichtbaren Objektinstanzen des Katalogs, einschließlich der Außenmodelle. Instancing, Abschattung und der momentane Bildausschnitt ändern diesen Bestand nicht. Die parametrische Gebäudehülle und die unsichtbaren Kollisionskörper werden separat erfasst.

| Rolle | Blender-Modelle | Blender / gesamt |
| --- | --- | ---: |
| airstairs | airstairs | 3 / 3 |
| archivebox | archivebox | 12 / 12 |
| beacon | beacon | 12 / 12 |
| bellows | bellows | 9 / 9 |
| bench | bench, chargebench | 482 / 482 |
| cabinet | cabinet | 115 / 115 |
| cablereel | cablereel | 8 / 8 |
| cage | cage | 1077 / 1077 |
| cart | cart | 138 / 138 |
| ceilingvent | ceilingvent | 18 / 18 |
| chair | chair | 174 / 174 |
| coatrack | coatrack | 3 / 3 |
| controller | controller | 249 / 249 |
| cooler | cooler | 3 / 3 |
| copier | copier | 8 / 8 |
| counter | counter | 9 / 9 |
| crate | crate | 368 / 368 |
| departure | departure | 73 / 73 |
| desk | desk | 87 / 87 |
| exit | exit | 9 / 9 |
| flipclock | flipclock | 3 / 3 |
| gatemic | gatemic | 9 / 9 |
| gateplate | gateplate | 9 / 9 |
| grille | grille | 12 / 12 |
| hoist | hoist | 3 / 3 |
| hosefeed | hosefeed | 97 / 97 |
| hosereel | hosereel | 97 / 97 |
| junctionbox | junctionbox | 15 / 15 |
| kiosk | kiosk | 8 / 8 |
| ladder | ladder | 3 / 3 |
| lightstrip | lightstrip | 1164 / 1164 |
| lockers | lockers | 3 / 3 |
| mug | mug | 82 / 82 |
| notepad | notepad | 92 / 92 |
| panel | panel | 516 / 516 |
| pedestal | pedestal | 174 / 174 |
| phone | phone | 12 / 12 |
| pillar | pillar | 139 / 139 |
| pinboard | pinboard | 9 / 9 |
| pipeclamp | pipeclamp | 194 / 194 |
| pipesleeve | pipesleeve | 36 / 36 |
| plant | plant, plant_b | 121 / 121 |
| pump | pump | 134 / 134 |
| pumpsign | pumpsign | 19 / 19 |
| shredder | shredder | 6 / 6 |
| sidedoor | sidedoor | 90 / 90 |
| sizer | sizer | 39 / 39 |
| speaker | speaker | 9 / 9 |
| suitcase | suitcase | 3 / 3 |
| tasklamp | tasklamp | 9 / 9 |
| timeclock | timeclock | 3 / 3 |
| tower | tower | 3 / 3 |
| trailer | trailer | 3 / 3 |
| traverse | traverse | 677 / 677 |
| tray | tray | 8 / 8 |
| tug | tug | 3 / 3 |
| valve | valve | 134 / 134 |
| vent | vent | 21 / 21 |
| wallclock | wallclock | 44 / 44 |
| workstation | workstation | 174 / 174 |

Insgesamt 60 Objektrollen und 7034 Instanzen. Für alle ist ein Blender-Modell verfügbar. Beide Qualitätsstufen verwenden dieselben Dateien. Der [Regelkatalog](inventar.json) enthält alle Modelle, Kontaktpunkte, belegten Materialplätze und zulässigen parametrischen Ausnahmen.

Die Architektur umfasst 1138 Boden- und ebenso viele Deckenflächen, 3636 Wandsegmente einschließlich Glas und Zielpfosten, 1198 Verbindungen und 2708 variable Rohrabschnitte im Untergrund. Dazu kommen 3 zusammenhängende Technikdächer mit jeweils zwei Leitungen. 5459 Rechtecke bilden die Kollisionen.

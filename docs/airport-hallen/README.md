# RESTLICHT · Offene Abflughallen

[Interaktiver Vorher-nachher-Vergleich](index.html) · [Kampagne](../kampagne/README.md) · [Spiel starten](http://127.0.0.1:8082/)

[![Die neue Abflughalle in Airport 03 am Vorfeld](transitsteg.jpg)](index.html#airport-03)

## Im Spiel

Jede Airport-Karte hat eine 20 × 20 m große Wartehalle und eine durchgehende Fensterfront über zwei Module. Die drei Hallen enthalten jeweils vier frei stehende Sitzgruppen mit einem mindestens 2,20 m breiten Mittelgang in beiden Richtungen. In Airport 03 liegen die Halle und die Fensterfront am selben Ort. Der Blick reicht von den Sitzen bis zum Tower.

| Karte mit Bildübersicht | Module der Halle | Fensterfront | Grün auf 8,60 m | Grün auf 10 m | Lösungsweg vorher → jetzt |
| --- | --- | --- | ---: | ---: | ---: |
| [01 · Letzter Aufruf](airport-01.jpg) | 42, 43, 51, 52 | 53–62 | 3 | 2 | 266,69 → 265,15 m |
| [02 · Doppelterminal](airport-02.jpg) | 72, 73, 83, 84 | 54–65 | 9 | 5 | 313,53 → 308,83 m |
| [03 · Transitsteg](airport-03.jpg) | 70, 71, 82, 83 | 71–83 | 12 | 6 | 384,01 → 379,62 m |

Die 37 grünen Durchgänge aus der Studie sind alle erweitert. Die 486 Objekte in den 71 angrenzenden Modulen einschließlich der Leuchten bleiben an ihren ursprünglichen Positionen. 24 Öffnungen haben kurze Wandstücke und einen Sturz auf 6,55 m Höhe. Bei 13 Öffnungen entfällt die Wand bis zur 7,25 m hohen Decke. Dazu kommen die zwölf inneren Modulgrenzen der drei Hallen.

Der Generator platziert die Hallen in 02 und 03 an anderen Stellen als im ersten Versuch. So bleibt in 02 die Einrichtung an den grünen Übergängen erhalten. In 03 lässt sich die Halle direkt an der Glasfassade in einen vorhandenen Rundweg integrieren.

| Karte | Neue Verbindungen | Zum Ausgleich geschlossene Nebenwege | Abzweige | Rundwege |
| --- | --- | --- | ---: | ---: |
| [01](../kampagne/airport-01.svg) | 42–51 und 43–52 | 9–10 und 31–32 | 12 | 5 |
| [02](../kampagne/airport-02.svg) | 72–73 | 27–28 | 16 | 7 |
| [03](../kampagne/airport-03.svg) | keine | keine | 20 | 9 |

Die Raumfolge des Lösungswegs, die Gates, der Start und das Ziel blieben erhalten. Die Figur kann Kurven weiter innen nehmen. Die drei geänderten Karten erhalten eigene Bestzeiten pro Layoutrevision. Alte Rekorde bleiben unter den bisherigen Schlüsseln gespeichert. Die sechs anderen Kampagnenkarten und die Klassiker bleiben unverändert.

## Generator und Prüfung

1. Der [Katalog](../../tools/levels/catalog.ts) erstellt einen ersten möblierten Entwurf aus dem Seed. Die [Platzierungsprüfung](../../tools/levels/assets.ts) prüft den verbreiterten Durchlass, seine seitlichen Wandhalterungen und die Bewegungsfläche auf beiden Seiten. Freie Übergänge und ihre Nachbarräume sind für die Hallenplanung reserviert.
2. Die [Hallenplanung](../../tools/levels/airportHall.ts) bewertet zusammenhängende Vierergruppen nach Terminaltyp und Lage am Hauptweg. Sie schützt alle kürzesten Raumfolgen, prüft die Erreichbarkeit und gleicht zusätzliche Verbindungen über geeignete Nebenwege aus.
3. Der [Grundriss](../../tools/levels/layout.ts) erhält die Halle, die durchgehende Fensterfront und die neue Einrichtung. Erst dann werden die grünen Durchgänge verbreitert. An Kreuzungen bleiben kurze Rahmen als Orientierung. Der [Renderer](../../src/renderCampaign.ts) schließt freie Wandenden und führt Boden- und Deckenfugen weiter. Die [Beleuchtung](../../src/light.ts) behandelt Sonnenlicht und diffuses Fensterlicht getrennt.
4. Die [Regressionstests](../../tests/airportOpenings.test.ts) prüfen die historischen 37 Modulpaare, ihre Einrichtung und die freien Wege. [Weitere Seeds](../../tests/airport-hall-layout.test.ts) prüfen die variable Platzierung und die Auswahl der Kioske. [Darstellungstests](../../tests/airport-halls-render.test.ts) prüfen Abschlüsse, Fugen, Sicht und Licht. Der Generator bleibt im Build und ist kein Bestandteil der PWA.

Die Standardsuche lieferte 32 geeignete Entwürfe aus 192 Airport-Seeds. Der Simulator erreichte in allen 32 das Ziel. Bei den drei veröffentlichten Karten wurden die 49 verbreiterten oder ganz offenen Übergänge jeweils in beide Richtungen an drei Stellen geprüft. Die 294 Überquerungen bestanden. Die Bildübersichten oben zeigen die Übergänge, zwölf Hallendiagonalen, alle neun Gates und die drei Ziele. Die [Kameraproben](bildpruefung.json) dokumentieren die komplette Referenzfahrt in den Grafikstufen Hoch und Sparsam.

## Archiv der ursprünglichen Studie

Die folgenden Angaben dokumentieren die getrennten Versuche vor der Umsetzung. Der interaktive Vergleich zeigt sie über die drei Schaltflächen neben „Im Spiel“.

**Empfehlung für Airport 01**  
Den Durchgang zwischen den Modulen 53 und 62 an der Fensterfront vollständig öffnen. Die Bankreihe, die Deckenleuchten und der Blick zum Tower verbinden die beiden Module zu einem zusammenhängenden Wartebereich. Die nächste Engstelle bleibt als Orientierung vor dem Gate erhalten. Mobiliar, Lösungsstrecke und Anzahl der Rundwege bleiben gleich.

[![Airport 01 am Tower. Links der heutige Durchgang, rechts der vollständig offene Entwurf.](vergleich.jpg)](index.html)

Alle Aufnahmen stammen aus dem Spielrenderer. Für den Vergleich wurden lokale Kopien der drei Kampagnenkarten verwendet. Die Studie bezieht sich auf den Stand vor der Umstellung. Das Archiv enthält die Studie unter `docs/airport-hallen`. Sie lässt sich dort offline öffnen.

### Wo eine Öffnung am meisten bringt

Die fünf ausgewählten Durchgänge waren vor dem Umbau 6 m breit und 5,30 m hoch. Die Tabelle zeigt den vom Analyzer berechneten Weg vom Start zum Ziel. Die Werte sind auf Zentimeter gerundet. Bei mehreren Übergängen pro Zeile wurden beide zusammen verändert.

| Karte und Module | Heute | 8,60 × 6,55 m | 10 × 7,25 m | Empfehlung |
| --- | ---: | ---: | ---: | --- |
| 01 · 53–62 | 266,69 m | 266,69 m | 266,69 m | Bis zur Decke öffnen |
| 02 · 54–65 und 65–64 | 313,53 m | 311,94 m | 311,65 m | Die Ecke am Vorfeld öffnen, wenn ein um 1,88 m kürzerer Weg vertretbar ist |
| 03 · 52–53 und 53–65 | 384,01 m | 384,01 m | 384,01 m | Mit 8,60 m Breite bleibt die Abzweigung gut erkennbar |

Alle sechs Entwürfe bestehen die Architektur- und Möblierungsprüfung sowie den simulierten Lauf zum Ziel. Die Zahl der unabhängigen Rundwege bleibt bei 5, 7 und 9. Die Laufzeit des Referenzspielers ändert sich bei vollständiger Öffnung nur in Airport 02, von 117,075 auf 116,475 Sekunden.

### Bestehenden Durchgang verbreitern oder neuen Weg schaffen

| Airport | Durchgänge | Davon ohne Umstellen vollständig zu öffnen | Geschlossene Wände | Weg kürzer | Weg gleich | Durchgang blockiert |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 01 | 76 | 5 | 51 | 35 | 16 | 0 |
| 02 | 105 | 14 | 73 | 51 | 21 | 1 |
| 03 | 128 | 18 | 90 | 53 | 37 | 0 |
| Gesamt | 309 | 37 | 214 | 139 | 74 | 1 |

Bei bestehenden Durchgängen wurde jede Öffnung separat auf 8,60 m und 10 m verbreitert und mit der unveränderten Einrichtung geprüft. Die 37 Kandidaten bestehen beide Varianten. Die Kombination mehrerer Öffnungen braucht eine eigene Prüfung.

Für die geschlossenen Wände wurde jeweils eine einzige Wand durch einen raumhohen Durchgang ersetzt und die Navigation mit den bisherigen Hindernissen neu berechnet. **In Airport 01 verkürzt ein Durchbruch zwischen 4 und 5 den Weg von 266,69 auf 145,35 m.** In Airport 02 blockiert bei 49–60 die Einrichtung die Durchgangsachse. An 37 der 214 Wände hängen Objekte. Auch bei gleicher Weglänge kann daher eine Umgestaltung nötig sein.

Wer einen zusätzlichen Durchgang möchte, kann zum Ausgleich einen anderen Nebenweg schließen. In drei Gegenproben blieben dadurch die kürzeste Raumfolge, die Streckenlänge auf Zentimeter und die Zahl der Rundwege erhalten. Die Möblierungsprüfung und der simulierte Lauf waren erfolgreich.

| Airport | Öffnen | Schließen | Umzustellen |
| --- | --- | --- | --- |
| 01 | 51–60 | 60–69 | nichts |
| 02 | 44–55 | 37–48 | ein Kiosk |
| 03 | 103–104 | 104–105 | drei Bänke und eine Stütze |

### Eine Halle aus vier Modulen

Die 20 × 20 m großen Hallen im Bildvergleich liegen an anderen Stellen als die fünf Durchgänge. Im Test wurden alle vier inneren Modulgrenzen vollständig geöffnet und die Einrichtung neu verteilt. Die Ziele blieben erreichbar, die Strecken auf Zentimeter gleich. Die große freie Fläche würde von Sitzinseln, Stützen und frei hängenden Wegweisern profitieren.

| Airport | Module | Zusätzliche Verbindungen | Rundwege vorher → nachher |
| --- | --- | ---: | --- |
| 01 | 42, 43, 51, 52 | 2 | 5 → 7 |
| 02 | 35, 36, 46, 47 | 1 | 7 → 8 |
| 03 | 3, 4, 15, 16 | 2 | 9 → 11 |

Diese Varianten überschreiten die Vorgabe für Rundwege im [Kartenkatalog](../../tools/levels/catalog.ts). Für neue Karten sollte der [Generator](../../tools/levels/layout.ts) die Halle bereits beim Planen der Verbindungen berücksichtigen. So lassen sich die zusätzlichen Wege an anderer Stelle einsparen. Die [Möblierung](../../tools/levels/assets.ts) folgt anschließend. Änderungen an Wänden und Durchgängen ergeben eine neue Layoutrevision, für die das Spiel [eigene Bestzeiten](../../src/sim.ts) führt.

### Darstellung und Messgrenzen

Die Studie entfernt die betreffenden Wandsegmente auch aus der Kollision. Die logischen Übergänge bleiben für [Sichtbarkeit](../../src/visibility.ts) und Navigation erhalten. Bei voller Öffnung entfallen im [Renderer](../../src/renderCampaign.ts) die seitlichen Rahmen und der Sturz. Freie Außenecken am Knick bekommen einen Abschluss. Schildträger, Wandobjekte und Licht müssen bei einem Einbau erneut geprüft werden.

Bei je 48 festen Kamerapositionen pro Karte blieb der höchste Wert für Zeichenaufrufe in hoher Qualität bei den fünf verbreiterten Durchgängen unverändert bei 122, 162 und 163. In der zusätzlichen Nahansicht am Fenster von Airport 02 stieg der Wert von 74 auf 96 bei voller Öffnung. Vor einem Einbau sollte die Bildrate auf schwächeren Geräten geprüft werden. Der [Messdatensatz](karten.js) enthält die Modulpaare, Einzelprüfungen, Kamerawerte und Kennzahlen der gezeigten Varianten.

### Office und Tunnels

Bei einer ergänzenden Möblierungsprüfung ließen sich in Office 18 von 176 Durchgängen und in Tunnels 72 von 713 Durchgängen einzeln auf volle Modulbreite und Raumhöhe öffnen. Im Büro bieten sich zusammenhängende Arbeitsplatzgruppen an. In Tunnels würde ich die engen Wartungsgänge beibehalten und größere Öffnungen auf Pumpenräume beschränken. Für diese beiden Welten wurden keine Bildvarianten oder Testläufe mit geänderter Geometrie erstellt.

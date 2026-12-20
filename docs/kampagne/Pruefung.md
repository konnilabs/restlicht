# RESTLICHT · Abnahme der Kampagne

[Spiel](http://127.0.0.1:8082/) · [Grundrisse und Kandidaten](index.html) · [Kartenwerte und Blender-Anteile](Vergleich.md) · [Anleitung](README.md)

Die Tabelle der Spielwege enthält die [neuen Airport-Hallen](../airport-hallen/README.md). Die übrigen Messungen und Update-Prüfungen dokumentieren die erste Kampagnenfreigabe. Die [nachfolgende Version mit eigenen Schritten, Kamerafahrt und Statistik](../entwicklermodus/README.md) nutzt weiterhin dieselben neun Karten.

Die [Prüfung der Markierungsleuchten, Aktenvernichter und oberen Rohrschellen](../ausbau4/README.md) vergleicht die Routen aller neun Karten und dokumentiert den damaligen Offline-Test. Die [Prüfung der Lautsprecherzeilen](../ausbau5/README.md) ergänzt die neuen Einbauorte und den jüngsten PWA-Test.

## Karten und Spielbarkeit

Für jeden der neun Plätze wurden 64 Entwürfe mit den Seeds 387291 bis 387354 untersucht. 99 von 576 Entwürfen bestanden die Auswahlbedingungen. Die [Pläne und Suchprotokolle](auswahl) enthalten die besten Alternativen, Kennzahlen und Ablehnungsgründe. Jede freigegebene Karte hat eine zusammenhängende begehbare Komponente. Keiner der neun Referenzwege erfordert Ducken.

| Karte | Testschritte | Länge im Netz | Abzweige | Zyklen | Suchläufe am Ziel |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Spätschicht](office-01.svg) | 1.846 | 120,2 m | 6 | 2 | 48/48 |
| [Querflügel](office-02.svg) | 2.127 | 138,3 m | 7 | 3 | 48/48 |
| [Glasarchiv](office-03.svg) | 2.505 | 160,3 m | 9 | 4 | 48/48 |
| [Letzter Aufruf](airport-01.svg) | 3.968 | 265,1 m | 12 | 5 | 48/48 |
| [Doppelterminal](airport-02.svg) | 4.624 | 308,8 m | 16 | 7 | 48/48 |
| [Transitsteg](airport-03.svg) | 5.672 | 379,6 m | 20 | 9 | 48/48 |
| [Rücklauf](tunnels-01.svg) | 6.969 | 428,1 m | 20 | 10 | 48/48 |
| [Druckkammer](tunnels-02.svg) | 8.466 | 518,7 m | 26 | 13 | 48/48 |
| [Unterstrom](tunnels-03.svg) | 10.126 | 624,7 m | 32 | 16 | 45/48 |

Der [Testfahrer](../../tools/levels/drive.ts) folgte dem berechneten Weg auf jedem der neun exportierten Grundrisse mit normalen Bewegungs- und Blickbefehlen in 25-ms-Schritten. Nur die Spielsimulation verändert die Position. Der Durchtritt durch das Ziel löste überall das Ergebnis aus. Die angegebenen Längen sind die Dijkstra-Ergebnisse auf einem abgetasteten Netz. Die tatsächliche Laufstrecke der Testfigur findet sich unter `play.length` in den Einzelberichten. Sie weicht wegen Abbremsen, Kurvenschnitt und Zielschwelle geringfügig ab.

Die Suchläufe in der letzten Spalte sind davon unabhängige Schätzungen ohne Lösungskenntnis. Insgesamt fanden 429 von 432 Suchern innerhalb des Budgets zum Ausgang. Tunnels 03 bleibt der wichtigste Kandidat für einen menschlichen Spieltest. Zwei Sucher mit Erkundungspräferenz und einer mit Geradeauspräferenz überschritten das Budget. In Tunnels 02 war das Zentrum einer Landmarke an den untersuchten Abzweigungen auf dem Anmarsch nie als ausreichend beleuchtet und direkt sichtbar eingestuft. Das misst keine indirekten Hinweise wie Lichtschein aus einem Nebenraum. Menschliche Erstversuche, Lernkurve und subjektiver Spielspaß wurden nicht erhoben.

## Fenster, Leuchten und Ausgang

Der [Bildvergleich](details/index.html) zeigt sechs Ansichten vor und nach den Korrekturen in 1600 × 900 auf der Stufe Hoch. Die Aufnahmen stammen aus dem Spielrenderer. Die Kameras stehen jeweils an derselben Stelle. Die Revisionen aller neun Karten, die Kollisionen und die Referenzwege blieben unverändert.

* **Office.** Auf den drei Technikdächern stehen sechs, sieben und acht Blender-Lüfter. Die Dachflächen liegen 1,35 m unter dem Fußboden und reichen am Anfang und Ende der Fassade je 16 m über die Glasfläche hinaus. Der [Fenstertest](fenster.json) überprüfte 24 Abschnitte einschließlich der drei klassischen Aussichten. In 192 Ansichten mit beiden Augenhöhen und Grafikstufen trafen alle 960 Strahlen am Übergang zum Panorama das Dach. Eine Kontrollaufnahme mit ausgeblendeter Dachfläche änderte in jeder Ansicht mit Blick nach unten das Bild.
* **Airport.** Auf [48 Aufnahmen](lichtbaender.json) der vier Karten wurden die Decken in Hoch und Sparsam kontrolliert. Zuvor überstrahlte der helle Fleck hinter dem Diffusor das Gehäuse. Die 1.164 Lichtbänder der Kampagne und 73 im Klassiker besitzen jetzt je eine zugehörige Lichtquelle am Modell. Der [Leuchtentest](../../tests/airport-light.test.ts) prüft Diffusor, Deckenkontakt, Lichtposition und das Verhältnis von direkter Beleuchtung zu Rückstrahlung in der Kampagne. Die Außenansicht blieb unverändert. In 64 zusätzlichen Flughafenansichten waren keine Lücken am Vorfeld sichtbar.
* **Zielportal.** Das neue [Blender-Modell](../../art/blender/generated/exit.blend) hat 23.220 Dreiecke und sechs Materialien. Die Lichtlamellen liegen 18 cm hinter der Zielschwelle. Die [Gebäudeanschlüsse](../../src/portal.ts) folgen der jeweiligen Wandtiefe. In [96 Ansichten](portal.json) aller [zwölf Ausgänge](Portale.jpg) maß der Test 2,42 m lichte Breite. Die nächstgelegene Fläche der Lamellen lag bei den Randproben mindestens 14,59 cm entfernt. Die Nahgrenze benötigte einschließlich Schrittbewegung bei 110° und 16∶9 höchstens 11,71 cm. Alle 72 kurzen Anläufe durch die Öffnung lösten das Ziel aus. 44 Anläufe gegen die Pfosten stoppten. Vier weitere Seitenpositionen waren im klassischen Keller durch Wände gesperrt. Die [Simulationstests](../../tests/portal-crossing.test.ts) reproduzierten vor der Korrektur bei elf Karten einen Rundungsfehler beim Gleiten entlang des Pfostens. Eine Toleranz von 0,0000001 m an der Schwelle berücksichtigt diesen Fall.

## Technische Prüfungen

* Der lokale Lauf und der Linux-Builder bestanden 147 Vitest-Tests, zwei SDK-Tests, die Prüfung aller 41 Blender-GLBs, den TypeScript-Check, den Katalogtest und den Vite-Produktionsbuild. Der bestehende XTend-0.9.1-Pin ist unverändert. Der Vite-Modulgraph schließt Kartenwerkzeuge, den Testfahrer und Entwicklerberichte aus.
* Die [15 × 9-Referenz](../../tests/analyzerGraph.test.ts) lieferte 46, 46 und 28 Schritte, 6, 12 und 8 Abzweige, 0, 6 und 7 Zyklen sowie 18, 12 und 12 Sackgassen. Alle 135 Zellen waren jeweils erreichbar. Die ersten zwei Varianten teilten denselben Weg. Zusätzliche Fälle prüfen Gewichte, Knicke, die offene Halle, parallele Wege und den einseitig angebundenen Ring.
* Die Negativtests erfassen falschen Wandkontakt, schwebende Möbel, Stühle im Durchgang, blockierte Passagen, zu niedrige Anbauten, Glas vor der Ziellinie, ungültige Licht- und Rohranker, GLB-Fehler und konkurrierende Ersatzmodelle. Der Exporttest vergleicht zwei eigene temporäre Builds byteweise mit der Freigabe. Ein Einzeltausch lässt die anderen Dateien unverändert. Ein absichtlich beschädigter Export erhält den vorherigen gültigen Katalog.
* Eine separate Projektkopie erzeugte Office 04 mit Seed 900089 und einem Weg von 197,2 m. Das Backen und Prüfen aller zehn Karten sowie ein nachfolgender Einzeltausch von Office 02 gelangen. Der ausgelieferte Katalog blieb unberührt. Nach dem Einzeltausch stimmten die neun gemeinsamen Kartendateien byteweise mit der Auslieferung überein.
* [Chromium](browser.json) und [WebKit](webkit.json) starteten alle neun freigegebenen Karten offline im Docker-Build. Geprüft wurden auch Karte, Zoom, Pause, Neustart, Fehler beim Index, beschädigte JSON-Antworten und veraltete GLB-Ladeergebnisse. Bei den geprüften Neustarts blieben Geometrie- und Texturzähler stabil. Chromium durchlief Office 01 mit einem unabhängigen Rasterfahrer in 42,33 s und prüfte Ergebnis, nächsten Level und Rekord nach Neustart.
* Die [sechs klassischen Durchläufe](../browser.json) über den normalen Eingabepfad bestanden ebenso wie die WebKit-Prüfungen der Klassiker. Der klassische Bildtest lief in einer getrennten Arbeitskopie, um die bisherigen Titelbilder zu bewahren. Lichtabschattung, Wasser und Parallaxe bestanden die Vergleichsprüfungen.
* [Sichtkontrolle](bildpruefung.json) mit dem echten Renderer und derselben Spielsimulation für Office 01, Airport 01 und Tunnels 01 in Hoch und Sparsam. Die Bewegung läuft mit 40 Schritten pro Sekunde. Alle 2,5 Spielsekunden wird ein Bild gerendert. Zwölf Kontrollpunkte pro Lauf wurden als Bildschirmfotos erfasst. Korrigiert wurden unter anderem die Überstrahlung der Terminalwände, überlappende Flächen an Türöffnungen und die Position der Rollcontainer unter dem Kabelkanal.
* [Modelltest](lod.json) mit dem echten Blender-Schreibtisch und konkurrierendem Quader. Bei 2, 12 und 36 m waren in Hoch und Sparsam jeweils alle vier Materialgruppen sichtbar. Es gab keine sichtbare konkurrierende Ersatzgeometrie. Das Ausblenden des Schreibtischs ergab pixelgenau dieselbe Ansicht wie eine separat ohne Schreibtisch erzeugte Szene. Die übrigen Rollen wurden über Modellzuordnung, GLB-Integrität und gemeinsame Renderingpfade geprüft. Die Pixelmessung über alle Entfernungen bezieht sich auf den Schreibtisch.
* Der lokale Docker-Container lieferte alle 106 Dateien bytegleich zum lokalen Build. Die 105 Nutzdateien sind mit SHA-256 im Service Worker verzeichnet. Die Updates vom Klassikerstand `6eb87339ed25b9e7272f` und vom ersten Kampagnenstand `3596a47b84e980c13c8e` wurden getrennt getestet. In beiden Fällen blieb bei zwei offenen Tabs die jeweilige Vorgängerversion aktiv. Nach dem Schließen beider Tabs und dem erneuten Öffnen war nur `26df8c6e969851671e45` im Cache. Die gespeicherten Testwerte für klassische und neue Rekorde und die Einstellungen blieben erhalten. Sieben GLBs einschließlich Zielportal, Lichtband und Dachlüfter wurden offline mit der lokalen Dateigröße abgeglichen. Die drei ersten Kampagnenkarten starteten ohne Netzwerk.

## Vergleich am selben Rechner

Chromium 161.0.8219.4, Apple M4, ANGLE/Metal, 1280 × 720, Service Worker deaktiviert, eigenes Browserprofil je Messung. Verglichen wurden jeweils der zuvor laufende Klassiker und die erste Kampagnenkarte pro Thema. Die Lastmessung ist ein gleichmäßiger Kameraschwenk am Start. Nach 24 Vorlaufframes wurden 120 Frameabstände ausgewertet. Draw Calls enthalten die Nachbearbeitung. Die Ladezeit reicht vom Klick bis zum ersten Spielframe und ist eine Einzelmessung. Sie kann schwanken. Die Messung erfasst weder Extremfälle in den größten Karten noch die Leistung realer Mobilgeräte.

| Thema | Grafik | Laden vorher → jetzt | Median vorher → jetzt | p95 vorher → jetzt | Draw Calls im Median vorher → jetzt |
| --- | --- | ---: | ---: | ---: | ---: |
| Office | Hoch | 448 → 349 ms | 16,7 → 16,7 ms | 16,7 → 16,7 ms | 79 → 86 |
| Airport | Hoch | 385 → 715 ms | 16,7 → 16,7 ms | 16,7 → 16,8 ms | 57 → 87 |
| Tunnels | Hoch | 347 → 487 ms | 16,7 → 16,7 ms | 16,7 → 16,7 ms | 52 → 51 |
| Office | Sparsam | 396 → 330 ms | 16,7 → 16,7 ms | 16,7 → 16,7 ms | 65 → 72 |
| Airport | Sparsam | 380 → 702 ms | 16,7 → 16,7 ms | 16,8 → 16,7 ms | 43 → 73 |
| Tunnels | Sparsam | 348 → 461 ms | 16,7 → 16,7 ms | 16,7 → 16,7 ms | 37 → 37 |

[Vorher](vorher.json) · [Nachher](nachher.json) · [Messskript](../../tools/levels/performance.mjs)

## Wiederholen

Im Projektverzeichnis mit installiertem Playwright-Chromium und WebKit ausführen. Für die Browserprüfungen muss der Docker-Container auf Port 8082 laufen.

```sh
npm test
npm run build
npm run test:lod
node tools/levels/portal.mjs --hd
node tools/levels/windows.mjs
npm run test:campaign
node tools/levels/browser.mjs --webkit
npm run test:browser
node tools/webkit.mjs
node tools/levels/performance.mjs
```

Für den lokalen Bildvergleich und die Alternativen im freigegebenen Seed-Bereich diese drei Befehle in Reihenfolge ausführen.

```sh
npm run levels:generate -- --approved
node tools/levels/visual.mjs
node tools/levels/gallery.mjs
```

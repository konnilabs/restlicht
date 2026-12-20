# RESTLICHT · Kampagne und Kartenwerkzeuge

[Spiel starten](http://127.0.0.1:8082/) · [Grundrisse, Spielbilder und Alternativen](index.html) · [Vergleich und Modellanteile](Vergleich.md) · [Abnahme](Pruefung.md)

Unter **Kampagne** zuerst einen Ort, dann eine der drei Karten wählen. Alle neun sind frei anwählbar. Im Spiel öffnet M den Plan. Bei großen Karten lässt sich die Umgebung der Figur vergrößern. Die Zeit läuft während des Kartenlesens weiter. Die türkisfarbenen Lichtlamellen markieren den Ausgang. Unter **Klassiker** bleiben die früheren Startpositionen, Grundrisse und IDs erhalten. Bestzeiten werden je Kartenversion gespeichert.

Die folgenden Pläne verraten den Lösungsweg. Die SVG-Dateien lassen sich im Browser direkt öffnen. Auf der rechten Seite schalten Klick, Leertaste oder Eingabetaste die Ebenen um.

![Drei Kampagnenkarten und Ansichten aus dem Spiel](Einblicke.jpg)

[Vorher-nachher-Vergleich](details/index.html) mit sechs identischen Kamerapositionen. Die Trennlinie lässt sich per Maus, Touch oder Pfeiltasten verschieben.

Die [offenen Abflughallen](../airport-hallen/index.html) verbinden in jeder der drei Airport-Karten vier Module zu einer 20 × 20 m großen Halle. Alle 37 grün markierten Durchgänge sind verbreitert. Der [Prüfbericht](../airport-hallen/README.md) zeigt die neuen Wege und den Vergleich zur ursprünglichen Studie.

Die [Lautsprecherzeilen](../ausbau5/README.md) hängen in den drei Airport-Karten an zwei, drei und vier Innenwänden. Je eine hängt in der großen Abflughalle. Die Montage lässt die bisherigen Laufwege und Bestzeiten unverändert.

Der [vorige Ausbau](../ausbau4/README.md) ergänzt zwölf Markierungsleuchten an den Airport-Fenstern und sechs Aktenvernichter in den Office-Kopierräumen. Die neuen Kollisionskörper ändern die Versionen aller Office-Karten einschließlich des Klassikers. Alte Bestzeiten bleiben separat gespeichert. Alle neun berechneten Hauptrouten sind unverändert. Die oberen Rohrschellen kommen ausschließlich im Tunnels-Klassiker vor.

Die früheren Bildvergleiche zeigen [Ladebänke, Deckengitter und Wandkästen](../ausbau3/README.md), [Gepäckanhänger, Tischtelefon und Abluftgitter](../ausbau2/README.md) sowie [Pressekiosk, Pinnwand und Rohrdurchführungen](../ausbau/README.md). Alle neun Modelle sind in den neun Kampagnenkarten und den Klassikern zu finden.

## Aufbau

* Der ursprüngliche Stand legte die Architektur in drei Funktionen fest und richtete sie mit themenspezifischen Szenenbauern ein. Unter anderem wurden Stühle, Schreibtischzubehör und Leuchten im Client positioniert. Die ursprünglichen Grundrissfunktionen liegen jetzt für Vergleichstests in [classics.ts](../../tools/levels/classics.ts). [classics.json](../../src/classics.json) enthält ihre unveränderten Ergebnisse. Die drei klassischen Szenen behalten ihre bisherige Detailgestaltung und ihre Effekte.
* Die [Werkzeuge](../../tools/levels) laufen lokal mit Node ab 24 und der vorhandenen TypeScript-Toolchain. Nur die Suche und die explizite Freigabe erstellen Kampagnenkarten. Ein regulärer Produktionsbuild prüft die gespeicherten Dateien, führt den Typecheck aus und übernimmt die freigegebenen Karten. Der Docker-Builder erstellt bei den Tests zusätzlich zwei temporäre Vergleichskataloge. Das nginx-Image bekommt ausschließlich die Ausgabe aus dist.
* [XTend](../../src/main.ts) lädt den [Index](../../public/levels/index.json) und für die gewählte Karte eine einzelne JSON-Datei mit Integritätsprüfung. [THREE.js](../../src/renderCampaign.ts) verarbeitet die festgelegten Abmessungen, Öffnungen, Modelle, Montagepunkte und Lichtanker. [Karte](../../src/map.ts), [Kollision](../../src/sim.ts) und Szene teilen die Daten. Die PWA hält beim Installieren alle freigegebenen Ressourcen für den Offline-Betrieb vor.
* [Vite](../../vite.config.ts) bricht den Build ab, falls ein Kartenwerkzeug, der Testfahrer oder die Berichte in den Modulgraphen der App geraten. Lösungspfade, Ranglisten und Diagnoseberichte bleiben außerhalb von public. Der XTend-Pin einschließlich RMT-Kernel und die Herkunftsprüfung sind unverändert.
* Der Schlüssel einer Kampagnenbestzeit besteht aus Karten-ID und Layoutrevision. Diese deckt Start, Ziel, Öffnungen, Wände und Kollisionsformen ab. Material- oder Lichtänderungen allein lassen Rekorde bestehen. Der SHA-256-Wert im Index prüft separat die vollständige Datei. Die bisherigen drei Schlüssel mit Seed und Version bleiben gültig.

## Lokale Arbeitsschritte

Im Projektverzeichnis nach `npm ci` und `npm run sdk:sync` ausführen.

| Befehl | Wirkung |
| --- | --- |
| `npm run levels:generate -- --theme office --slot 2 --seed 387291` | Prüft 64 aufeinanderfolgende Seeds ab 387291 und schreibt die besten Entwürfe mit SVG und Bericht nach `.tmp/levels/office-02/`. |
| `npm run levels:generate -- --budget 128 --seed 500000` | Sucht je Platz 128 Kandidaten für die gesamte Kampagne. |
| `npm run levels:analyze -- --id office-02` | Liest den gespeicherten Stand, überprüft ihn, simuliert ihn und aktualisiert JSON und SVG in diesem Ordner. |
| `npm run levels:bake` | Materialisiert alle Seeds aus [selection.json](../../tools/levels/selection.json). Der vollständige Katalog wird aus einem temporären Verzeichnis erneut eingelesen und geprüft, bevor er den gültigen Stand ersetzt. |
| `npm run levels:bake -- --id office-02` | Tauscht nur diese Karte und den Index aus. Die acht anderen Kartendateien bleiben bytegleich und behalten ihre Änderungszeiten. |
| `npm run levels:verify` | Prüft Inventar, Inhalt, Anschlüsse, Kollision, Montage, Licht, Routing, alle Zielübertritte und den [Kennzahlenstand](../../tools/levels/metrics.json). Ein Fehler liefert einen von null verschiedenen Exit-Code. |
| `npm run build` | Baut die PWA aus dem geprüften Bestand. |
| `docker compose up -d --build --wait game` | Übernimmt den Stand in den lokalen Spielcontainer. |

**Einzelkarte austauschen.** Die Datei `search.json` nennt die gültigen Seeds mit Einzelabweichungen sowie alle konkreten Ablehnungsgründe. Die besten Entwürfe lassen sich direkt als SVG vergleichen. Den gewünschten Seed im entsprechenden Eintrag der Auswahl ändern, anschließend für diese ID backen und den Katalog verifizieren. Bei einem erschöpften Budget bleiben die freigegebenen Dateien erhalten. Zum Experimentieren mit einem ganzen Katalog unterstützt der Bake-Befehl auch `--out .tmp/probekatalog`. Nach einem Inventarwechsel den gesamten Katalog neu prüfen und backen.

**Zehnte Karte.** In [layout.ts](../../tools/levels/layout.ts) nach Office 03 zum Beispiel `profile('office', 4, 'Nachtarchiv', 10, 9, 0.81, 195, 11, 5, 'wings')` einfügen. Die Argumente nach dem Titel sind Spalten, Reihen, Wahrscheinlichkeit für die neueste aktive Zelle, Zieldistanz in Metern, Abzweige, Zyklen und Motiv. Die Suche mit `--theme office --slot 4 --seed 900000 --budget 128` ausführen. Einen zulässigen Seed als `office-04` in die Auswahl eintragen. Danach den gesamten Katalog backen, prüfen und den Build neu starten. Index und XTend-Liste folgen der Reihenfolge im Profil. Für die redaktionelle Galerie den Auswahltext für die vierte Karte ergänzen. Das Beispiel wurde in einer separaten Kopie mit Seed 900089 inklusive Zielübertritt geprüft und bleibt außerhalb der Freigabe.

**Neue Modellregel.** Ein neues Modell im [Blender-Bauwerkzeug](../../tools/blender/build_assets.py) registrieren und im [Modelltest](../../tools/blender/check.mjs) Abmessungen und Kontaktpunkte hinterlegen. Mit `node tools/blender/build.mjs --model NAME` nur dieses Modell exportieren. Im [Regelkatalog](../../tools/levels/assetsInventory.ts) Thema, Träger, Zonen, Höchstzahl, Freiraum, Höhe und gegebenenfalls das Elternmodell angeben. Varianten derselben Rolle wie bei plant und plant_b über roleOf zuordnen. In [assets.ts](../../tools/levels/assets.ts) die Rolle am gewünschten Gruppenplatz einplanen. Bei einer neuen Kontaktart auch Montageprüfung und Negativtest ergänzen. Die GLB muss die registrierten Anker, Maße, Blender-Herkunft und Materialslots besitzen. Einen neuen Kollidertyp bei Bedarf in [types.ts](../../src/types.ts) ergänzen. Regelversion erhöhen, `npm run assets:check`, vollständigen Bake und `npm test` ausführen. Weder Blender noch ein Blender-Export sind zum Spielen oder für den normalen Build erforderlich.

## Geometrie und Bewertung

Die Ausgangskarten messen 20 × 25 m, 30 × 38 m und 24 × 32 m. Ihre bisherigen Testpfade sind rund 38,5 m, 52,9 m und 57,0 m lang. Das sind Referenzwege des alten 20-cm-Rasterfahrers. Der Avatar hat 30 cm Radius, benötigt 1,80 m Höhe und geht mit 3,1 m/s. Geduckt sind es 1,20 m und 1,55 m/s. Die neuen Räume liegen auf einer Ebene und sind alle im Stehen erreichbar.

Die Rasterzahlen aus dem Entwurf wurden auf räumliche Module mit Platz für die echten Modelle übertragen. Ein Rasterpunkt steht hier für einen ganzen Raum. Die gewählten Kantenlängen von 7,5 m, 10 m und 6 m erlauben Doppelarbeitsplätze, Gate-Schalter oder Pumpengruppen samt Zugangsflächen. Die drei Stufen verwenden im Büro 7 × 6 bis 9 × 8, im Terminal 9 × 8 bis 12 × 10 und im Untergrund 14 × 12 bis 19 × 15 Räume. Die tatsächlich gemessenen Routen, Abzweige und Zyklen liegen in den vorgegebenen Suchbereichen.

Ein fester räumlicher Kern reserviert pro Profil unter anderem Umläufe, Flügel, Hallen oder Stege. Growing Tree füllt die übrigen Bereiche. Jeder zusätzliche Durchbruch muss einen Schlüsselraum auf der Referenzroute erhalten. Schleifen dürfen echte Abkürzungen bieten. Getrennte Zufallsfolgen für Grundriss, Bauteile, Gruppen, Licht und Suchläufe verhindern, dass eine neue Leuchte die Wände verschiebt. Ungültige Montage, versperrte Passagen und unerreichbare Ziele schließen einen Entwurf vor der Bewertung aus. Die Rangfolge gewichtet Distanz und Abzweige, dann räumliche Ähnlichkeit, Umgehungen und Erkennbarkeit. Acht Dreh- und Spiegelvarianten der normierten Öffnungen sowie die Raumfolge und Zykluszahl dienen dem Vergleich. Die [redaktionelle Auswahl](index.html) hält auch die abweichenden Entscheidungen zugunsten einer gleichmäßigeren Staffelung fest.

Die Navigation überprüft die vollständige Bewegung einer Spielerscheibe gegen Rechtecke und gerundete Ecken. Pro Durchgang werden der Mittelpunkt und weitere Punkte in höchstens 55 cm Abstand mit 4 cm zusätzlichem Randabstand zur Spielerscheibe getestet. Dijkstra sucht den kürzesten Weg auf diesem Netz bis zur Eintrittsschwelle. Die Messung ist eine Näherung. Ein Spieler kann zwischen den abgetasteten Punkten etwas anders abkürzen. Der Strukturgraph zählt Räume und begehbare Passagen. Für die Alternative zu einer Routenkante werden alle zugehörigen Durchtrittspunkte gesperrt. Der Bericht hält auch erzwungene Knicke, parallele Wege, Zyklusrang, Sackgassentiefen, Rückkehrkosten und Änderungen zwischen Rohbau und Möblierung fest.

An Verzweigungen und zwei Meter davor prüfen 16 Sichtstrahlen bis 36 m die Orientierung. Glas lässt Sicht zu und blockiert die Bewegung. Modellhöhe, Wandabschattung, Licht und Nebel fließen in eine gesonderte Lesbarkeitsschätzung ein. Die beiden Suchstrategien testen je 24 Läufe mit höchstens sechs Mal der Kantenzahl plus einem Schritt. Median und Quartile beziehen sich auf abgeschlossene Läufe. In Tunnels 03 scheiterten drei der 48 Suchläufe am Budget. Die physische Referenzroute erreichte das Ziel. Menschliche Erst- und Wiederholungsläufe stehen noch aus.

Die Kampagne nutzt die bestehenden Panoramen, den Vorfeldboden und die zugehörigen Außenmodelle. Pro Office-Karte gibt es eine zusammenhängende Aussicht. An jedem Fassadenabschnitt sitzt ein exportierter Blender-Lüfter auf dem Technikdach. Die Montageprüfung berücksichtigt die Standfläche, Leitungen und Mastfundamente. Die Dachfläche gehört wie die Fensterprofile zur Gebäudehülle. Die Lichtbänder im Airport beleuchten hauptsächlich den Raum unterhalb des Diffusors. Die Beleuchtungsanalyse und die Darstellung nutzen dafür dieselbe Zuordnung zwischen Leuchte und Lichtquelle. Die ortsgebundenen Sonderinszenierungen der Klassiker wie der reflektierende Wasserbereich am Lichtschacht und der schaltbare Kopierraumsensor verbleiben in den ursprünglichen Karten.

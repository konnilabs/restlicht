# RESTLICHT · Pressekiosk, Pinnwand und Rohrdurchführungen

[Spiel starten](http://127.0.0.1:8082/) · [Vorher, Entwurf und fertiges Modell](../ausgestaltung/index.html) · [Blender-Übersicht](../Blender-Kandidaten.html)

Jedes der drei Modelle steht im jeweiligen Klassiker und in allen drei Kampagnenkarten seiner Welt. Insgesamt sind es **59 neue Platzierungen**. In der Kampagne stieg die Anzahl der Blender-Instanzen von 6.795 auf 6.848. Alle neun Grundrisse, Hindernisse, Lichtanker und berechneten Routen sind unverändert.

| Modell | Klassiker | 01 | 02 | 03 | Dreiecke pro Modell | GLB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Pressekiosk](../../art/blender/generated/kiosk.blend) | 1 | 2 | 3 | 3 | 2.566 | [127,8 KiB](../../public/assets/models/kiosk.glb) |
| [Pinnwand](../../art/blender/generated/pinboard.blend) | 1 | 2 | 3 | 4 | 1.510 | [63,0 KiB](../../public/assets/models/pinboard.glb) |
| [Doppelrosette](../../art/blender/generated/pipesleeve.blend) | 4 | 8 | 12 | 16 | 1.208 | [63,0 KiB](../../public/assets/models/pipesleeve.glb) |

## Airport · Pressekiosk

[![Blick auf die Verkaufsstelle im Transitsteg](airport-03-1.jpg)](../ausgestaltung/index.html#airport/2)

Der Kiosk sitzt in der Westwand der klassischen Transferhalle und auf ausgewählten Stirnwänden der Kampagne. Die 30 Lamellen sind einzeln profiliert. Das kleine [Schließschild](kiosk-print.jpg) hängt an zwei Klammern. Aus der Hocke sind [Zylinderschloss und Griffe](kiosk-lock.jpg) in der unteren Schiene erkennbar. Schriftzüge und Schlüsselschalter teilen sich eine gemeinsame [Drucktextur](../../src/kiosk.ts).

Für jede 4,80 m breite Front prüft der Generator Wandkontakt, Abstand zum Boden, Freiraum und Sicht vom gegenüberliegenden Durchgang. Zwei erste Standorte schieden wegen einer Stütze in der Sichtachse aus. Auf Karte 02 steht der Kiosk jetzt in Raum 31 statt 33, auf Karte 03 in Raum 0 statt 68. Die Raum-IDs sind nullbasiert.

[Klassiker vorher](kiosk-before.jpg) · [Heute](kiosk.jpg) · [Frontalansicht](kiosk-front.jpg) · [Sparsam](kiosk-low.jpg) · [Blender-Skript](../../tools/blender/kiosk.py)

## Office · Pinnwand

[![Pinnwand mit zwei Aushängen vor dem Kopierraum](pinboard.jpg)](../ausgestaltung/index.html#office/1)

Die erste Pinnwand der Kampagne hängt in Spätschicht in Raum 18 vor dem Kopierraum. Im Klassiker befindet sie sich außen an der östlichen Kopierraumwand. Die Mitte liegt 1,52 m über dem Boden. Die abstehenden Papierkanten, Stecknadeln und eloxierten Profile sind ausmodelliert. Der [Filz](../../src/pinboard.ts) trägt Abdrücke älterer Aushänge. Die Beschriftung der [Hausverwaltung](pinboard-print.jpg) und der Wochenplan bleiben beim Drehen der Tafel korrekt ausgerichtet.

[Klassiker vorher](pinboard-before.jpg) · [Rahmen](pinboard-edge.jpg) · [Sparsam](pinboard-low.jpg) · [Kreuzung in Spätschicht](office-01-0.jpg) · [Blender-Skript](../../tools/blender/pinboard.py)

## Tunnels · Rohrdurchführungen

[![Druckringe über dem ersten Durchgang in Druckkammer](tunnels-02-1.jpg)](../ausgestaltung/index.html#tunnels/2)

In Druckkammer sind beide Platten gleich über dem [ersten Durchgang](tunnels-02-0.jpg) zu sehen. Jede trägt zwei offene Stahlringe mit Dichtlippen im Achsabstand von 37 cm. Unter der Deckenleiste verbleiben 4 mm. Beschriftete Durchgänge bleiben frei. Im [Klassiker](../../src/pipes.ts) drehen sich die Platten um 90° und umschließen die acht senkrechten Rohrenden bündig an der Decke. Zwischen Lippe und Bogen bleiben 8 mm.

Die geteilten Ringe, Schrauben und Gummilippen benötigen pro Platte 108 Dreiecke mehr als das erste Zielbudget von 1.100. Die drei Materialgruppen teilen sich alle Instanzen. Die [Materialberechnung](../../src/pipesleeve.ts) berücksichtigt die unterschiedliche Ausrichtung der Wand- und Deckenplatten.

[Klassiker vorher](pipesleeve-before.jpg) · [Heute](pipesleeve.jpg) · [Gesamtansicht](pipesleeve-wide.jpg) · [Sparsam](pipesleeve-low.jpg) · [Blender-Skript](../../tools/blender/pipesleeve.py)

## Einbau und Kontrolle

- Die [Montageregeln](../../tools/levels/assetsInventory.ts) und [Standortwahl](../../tools/levels/assets.ts) laufen ausschließlich beim Build. Die Platzierung erfolgt nach der Möblierung anhand lokaler Wandflächen und benachbarter Räume. Sie greift auf keinen Lösungsweg zu. Das Spiel lädt die fertig exportierten Karten.
- Alle 44 Modelle bestanden die [GLB-Prüfung](../../tools/blender/check.mjs). Ein erneuter Export der drei neuen Blender-Dateien mit Blender 5.3.1 ergab bytegleiche GLBs. Die [Kampagnentests](../../tests/details.test.ts) prüfen Sichtachsen, Abstände und Rohrachsen. Für die [Klassiker](../../tests/placements.test.ts) sind zusätzlich Wand- und Deckenkontakt abgedeckt.
- Die [Renderdaten](messungen.json) vergleichen die [ursprünglichen Messpunkte](../ausgestaltung/messungen.json) mit dem Ausbau. Insgesamt wurden 1.152 Ansichten bei 70° Sichtfeld auf „Hoch“ und „Sparsam“ ausgewertet. Pro Kampagnenansicht kamen höchstens drei Draw Calls hinzu. Im Tunnels-Klassiker waren es mit dem zusätzlichen Reflexionsdurchlauf bis zu sechs. Aussagen über die Bildrate auf konkreten Mobilgeräten erfordern eigene Messungen.
- 193 Vitest-Tests, zwei SDK-Tests und die Typprüfung bestanden. [Chromium](../kampagne/browser.json) und [WebKit](../kampagne/webkit.json) starteten alle neun Kampagnenkarten und alle drei Klassiker offline. In einer [separaten Prüfung der Klassiker](klassiker.json) konnten beide Browser jede neue GLB-Datei ohne Netzwerk laden. Der Docker-Container lieferte 109 Dateien bytegleich zum lokalen Build. Die Aktualisierung von `bb02eb008dd5ec69a74b` auf `a4b5f568fd5b4f5526dc` wurde mit zwei offenen Tabs getestet. Nach dem Wiederöffnen blieben die geprüften Bestzeiten und Einstellungen erhalten.

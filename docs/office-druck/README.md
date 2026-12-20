# RESTLICHT · Aufdrucke im Büro

[Spiel](http://127.0.0.1:8082/) · [Interaktiver Vergleich](../ausgestaltung/index.html#office/2) · [Tassenlogo als SVG](../../art/marketing/RESTLICHT-Tassenlogo.svg) · [Transparente PNG](../../art/marketing/RESTLICHT-Tassenlogo.png)

![Gleiche Kamerapositionen vor und nach der Korrektur. Das Tassenmotiv, die Schrankkarten und die Beschriftung der Papierablage sind wieder sichtbar.](vergleich.jpg)

## Schranktüren und Papierablagen

Der Klassiker zeichnete die Beschriftungen zusätzlich zum Blender-Modell. Die Kampagne lud die leeren Halter. Die [Druckvorlage](../../src/officePrint.ts) nutzt jetzt dieselben Texte und Farben für beide Spielmodi. In der Kampagne teilen sich die acht Kartenmotive eine Textur. Die Karten folgen der Drehung ihrer Möbel und werden mit ihnen ausgeblendet. Sie sitzen 2 mm vor dem Schrankpapier und 1 mm vor den Einlegern der Ablage, jeweils hinter den Metallkanten.

| Ansicht | Vorher | Heute |
| --- | --- | --- |
| Aktenbereiche | [Querflügel](archive-2-before.jpg) | [A–F, G–M und N–Z](archive-2.jpg) |
| Kopierraum | [Frontal](copy-1-before.jpg) | [Papier A4, Papier A3 und Toner](copy-1.jpg) |
| Kopierraum | [Seitlich](copy-angle-1-before.jpg) | [Seitlich in Sparsam](copy-angle-1.jpg) |
| Papierablage | [Stehend](tray-1-before.jpg) | [Vorlagen und Kopien](tray-1.jpg) |
| Papierablage | [Aus der Hocke](tray-angle-1-before.jpg) | [Aus der Hocke in Sparsam](tray-angle-1.jpg) |

Im [Archiv](classic-cabinet.jpg) und an der [Ablage im Klassiker](classic-tray.jpg) sind die ursprünglichen Einleger erhalten. Die drei Kampagnenkarten tragen 345 Karten an 115 Schränken und 16 an acht Ablagen. Bei der Browserprüfung waren alle 361 in Hoch und Sparsam sichtbar. Für jede Karte wurde der gerenderte Bildausschnitt aus einer begehbaren Position mit und ohne Aufdruck verglichen.

## Keramikbecher

Der bisherige Filter blendete den [Aufdruck](../../src/mug.ts) bei schräger Sicht und mit wachsendem Abstand früh aus. Jetzt wird für jeden Bildpunkt berechnet, wie viel Fläche die fünf Balken darin einnehmen. Bei großer Entfernung verschmelzen die Balken optisch. Das Motiv bleibt wie im Klassiker auf der dem Sitz zugewandten Seite. Ein kurzer Kontaktschatten unter dem Becher folgt dem Henkel.

| Bei 70° Sichtfeld und 1280 × 720, vergrößerte Ausschnitte | Vorher | Heute |
| --- | --- | --- |
| Stehend, Hoch | ![Vorher](mug-standing-side-before.png) | ![Jetzt](mug-standing-side.png) |
| Stehend, Sparsam | ![Vorher](mug-standing-low-before.png) | ![Jetzt](mug-standing-low.png) |
| Aus größerer Entfernung | ![Vorher](mug-far-before.png) | ![Jetzt](mug-far.png) |

An allen 90 Standorten war der Aufdruck in beiden Grafikstufen aus einer freien Stehposition messbar. Die Nahaufnahmen zeigen die Becher in [Spätschicht](cup-1.jpg), [Querflügel](cup-2.jpg), [Glasarchiv](cup-3.jpg) und im [Klassiker](classic-mug.jpg).

Die [Tests der Kartenhalter](../../tests/office-print.test.ts) prüfen Montage, Texturausschnitt und gemeinsame Sichtbarkeit bei Raumwechseln. Die [Tassentests](../../tests/mug-print.test.ts) prüfen die Glasur und den Kontakt zum Schreibtisch. Karten, Modellgeometrie und Bestzeitkennungen bleiben unverändert.

---
schema: restlicht.art-review.v1
theme: airport
engine: "0.2.0"
revision: faa7443
status: completed
implemented: 5
remaining: 0
maps: ["airport-01", "airport-02", "airport-03", "airport"]
units: m
coordinate_order: [x, y, z]
---

# Airport · Die stehen gebliebene Uhr

**[Rang 5 ist umgesetzt](../../ausbau10/README.md).** Alle neun Kampagnenschalter und der Schalter im [Klassiker](../../ausbau10/airport-classic.jpg) tragen je ein Durchsagemikrofon. Die [Kapsel](../../ausbau10/airport-capsule.jpg) zeigt zur Personalseite. Der Sockel sitzt auf der 1,055 m hohen Arbeitsplatte.

**[Rang 4 ist umgesetzt](../../ausbau9/README.md).** Die [Fluggasttreppe mit der Nummer 17](../../ausbau9/airport-03.jpg) steht in allen vier Airport-Karten auf dem Vorfeld. Ihr Schatten folgt derselben Sonnenrichtung wie der des Schleppers.

**[Rang 3 ist umgesetzt](../../ausbau8/README.md).** Je ein Kabinenkoffer liegt in den Räumen mit den IDs 43, 83 und 71 auf vier Querstreben des Gepäckwagens. Der [Anhänger](../../ausbau8/airport-tag.jpg) trägt die Flugnummer RL 331.

**[Rang 2 ist umgesetzt](../../ausbau7/README.md).** An jeder der drei geprüften Westwände ist eine Anlage mit 20 Fächern eingebaut. Der Airport-Klassiker bleibt unverändert.

**[Rang 1 ist umgesetzt](../../ausbau6/README.md).** Die Uhr hängt jetzt in allen drei großen Abflughallen. Die folgenden Bestandszahlen beziehen sich auf die Prüfung vor dem Einbau.

**Erste Wahl ist eine doppelseitige Fallblattuhr in der Abflughalle von Airport 01.** Beim Blick über die Sitzinsel hebt sie sich vor der hellen Nordwand ab. Die vier Ziffern zeigen dieselbe Zeit wie die [Abflugtafeln](../../../src/wayfinding.ts) um 05:42 Uhr. Wer aus der Gegenrichtung kommt, erkennt denselben Treffpunkt. Die Uhr gibt keinen Hinweis auf den Lösungsweg.

Die [vorige Runde](../Airport.md) brachte Pressekioske, Gepäckanhänger, Ladebänke, Markierungsleuchten und Lautsprecherzeilen. Die drei aktuellen Kampagnenkarten verwenden jeweils 16 verschiedene GLB-Modelle. In 291 Räumen wiederholen sich 482 Sitzbänke einschließlich der Ladebänke und 138 leere Gepäckwagen. Für den nächsten Ausbau lohnt sich ein einzelnes markantes Motiv je Ort. Die große Fensterfront und die freien Wege durch die Halle sollen erhalten bleiben.

## Ursprüngliche Vorschläge in Einbaureihenfolge

Die Größen folgen Breite × Höhe × Tiefe. Die Stückzahlen gelten je Kampagnenkarte. Dreieckszahlen sind Zielbudgets pro Modell. Die Außenmaße schließen Griffe und Verkleidungen ein.

| Rang | Motiv und Ausarbeitung | Maße in Metern | Zielzahl | Dreiecke · Aufwand |
| --- | --- | --- | --- | --- |
| 1 | **Doppelseitige Fallblattuhr.** Vier schwarze Klappen mit elfenbeinfarbenen Ziffern, horizontaler Trennfuge und seitlichen Achsen. Kleine bernsteinfarbene Punkte zwischen Stunden und Minuten. Der anthrazitfarbene Kasten hängt an zwei Stahlrohren. | 2,40 × 0,96 × 0,34 ohne Rohre | 1 | 1.800–2.800 · mittel |
| 2 | **Gepäckschließfächer.** Sechs Spalten verschieden hoher Fächer in einer eingelassenen Front. Abgekantete Bleche, versenkte Griffe und unten Schrammen von Gepäckrollen. Nummern in einer gemeinsamen Textur, das Bedienfeld bleibt dunkel. | 3,80 × 2,19 × 0,09 sichtbar | 1 | 2.000–3.200 · mittel |
| 3 | **Vergessener Kabinenkoffer.** Ein einzelner Wagen trägt eine matte bordeauxrote Hartschale mit Doppelrollen, versenktem Griff, Reißverschluss und umgeknicktem Papieranhänger. Den schmalen Glanz an den Rippen im Fensterlicht prüfen. | 0,275 × 0,195 × 0,44 liegend | 1 | 2.200–3.200 · mittel |
| 4 | **Mobile Fluggasttreppe.** Zwischen Schlepper und Horizont steht eine seitlich sichtbare Treppe mit geschlossenen Wangen, gestanzten Stufen, Radkästen, Stützfüßen und gelben Handläufen. Aus dem Fenster fällt die unterschiedliche Bewegung der nahen und fernen Objekte auf. | 2,00 × 3,68 × 5,40 | 1 | 3.500–5.500 · hoch |
| 5 | **Durchsagemikrofon am Gate.** Ein schmaler Schwanenhals mit perforierter Kapsel, Sprechtaste und dunklem Kontrollring. Die stumme Durchsageanlage verbindet den geschlossenen Schalter mit der Lautsprecherzeile. | 0,16 × 0,37 × 0,22 | 3 | 600–1.100 · gering |

## Geprüfte Anker

Raum-IDs zählen ab null. Alle Weltpositionen stehen in der Reihenfolge X · Y · Z. Bei Koffer und Mikrofon bestimmt das vorhandene Elternmodell die Drehung. Die Standorte sind Beispiele für die aktuelle Geometrie. Bei neuen Karten sollten die Montageregeln über die Auswahl entscheiden.

| Karte und aktuelle GLB-Instanzen | Uhr · Gehäusemitte | Schließfächer · Rückwandmitte | Koffer · Wagen-ID | Treppe · Bodenmitte | Mikrofon · Schalter in Raum |
| --- | --- | --- | --- | --- | --- |
| [01 · Letzter Aufruf](../../../public/levels/airport-01.json) · 519 | 42 · (67,45 · 4,12 · 45) | 36 · (0,10 · 1,245 · 45) | `43/cart` | (103,70 · −0,70 · 54) | 12, 26, 38 |
| [02 · Doppelterminal](../../../public/levels/airport-02.json) · 712 | 72 · (67,45 · 4,12 · 65) | 77 · (0,10 · 1,245 · 75) | `83/cart` | (123,70 · −0,70 · 59) | 34, 60, 75 |
| [03 · Transitsteg](../../../public/levels/airport-03.json) · 863 | 70 · (107,45 · 4,12 · 55) | 72 · (0,10 · 1,245 · 65) | `71/cart` | (133,70 · −0,70 · 64) | 12, 44, 56 |

1. **Uhr.** Am nördlichen Ende der Sitzgruppe das nordwestliche Hallenmodul wählen. Gegenüber der Raummitte um 2,45 m nach +X versetzen. Die Anzeigen weisen nach ±Z. Die Abhängungen sitzen bei lokal X ±0,86 m und reichen von Y 4,60 bis 7,25 m. Zwischen Kasten und nächstem Lichtband bleiben entlang Z mindestens 2,24 m. Die Unterkante auf 3,64 m lässt den Blick über die Bank frei. Die Uhr bleibt vollständig im eigenen Modul. In 02 und 03 verläuft im Hintergrund eine Türöffnung. Dort die Schilder beim Annähern von beiden Seiten prüfen. Erhabene Ziffern oder ein matter Druck genügen im Licht der vorhandenen Bänder.
2. **Schließfächer.** Nur durchgehende massive Westwände in Gängen und Kreuzungen ohne Kiosk wählen. Bei +90° Drehung um Y zeigt die Front nach +X. Die Unterkante auf 15 cm lässt 18 mm bis zum Sockel. Vor der Front 1,20 m freihalten. Von 20 untersuchten Wandseiten bestehen sieben die Platzprüfung. In 01 bleibt Raum 36, in 02 sind es 22, 44 und 77, in 03 die Räume 48, 60 und 72. Die übrigen Stellen scheitern an Stützen, Bänken oder Wagen.
3. **Koffer.** Die Querstreben des [Gepäckwagens](../../../tools/blender/cart.py) fallen nach vorne ab. Die untere Mitte des Koffers liegt im Wagenkoordinatensystem bei (0 · 0,262975 · 0,145). Die Neigung um die lokale X-Achse beträgt etwa +8,25° gemäß `atan(0.145)`. Diese Neigung im GLB vorsehen, da der Karteneintrag nur die Drehung um Y trägt. Den Kontaktschatten auf die Querstreben begrenzen. Nur einen einzeln geparkten Wagen in einer Hallenecke beladen.
4. **Treppe.** Die vier Räder und die ausgefahrenen Stützen treffen das [Vorfeld](../../../src/airfield.ts) bei Y −0,70 m. X folgt der Kartenbreite plus 13,70 m, Z der halben Kartentiefe plus 14 m. Die Treppe verläuft parallel zum Glas. Der Fußabdruck reicht von 12,70 bis 14,70 m vor die Fassade. Am äußeren Rand beginnt der Übergang ins Panorama. Dort den Bodenkontakt aus flachem Blickwinkel prüfen. Das Morgenlicht und die Radschatten des [Schleppers](../../../src/tug.ts) als Vorlage nutzen. Die Treppe als Außenmodell von der lokalen Innenbeleuchtung ausnehmen.
5. **Mikrofon.** Auf der [Passagiertheke](../../../tools/blender/counter.py) liegt die Fußmitte bei lokal (−0,46 · 1,055 · 0,14). Der Kopf neigt sich zum Personal nach −Z. Die Oberkante bleibt bei 1,425 m unter der Monitorhöhe. Am B3-Schalter in 02 ergibt das die Weltposition (54,54 · 1,055 · 51,80). Bildschirm, Scanner und Statusfeld bleiben frei. Die Sockelunterseite braucht eine schmale Kontaktkante.

**Integrierter Klassiker.** In der [Abflughalle](../../../src/airport.ts) hängen bereits acht Wegweiser. Hier würde ich den Blick auf die Schilder freihalten. Die drei ineinandergeschobenen Wagen bleiben leer. Die Westwand trägt bereits Kiosk und Terminalgrafiken. Für diese Karte empfehle ich nur die Treppe bei (43,70 · −0,70 · 33) und das Mikrofon bei (18,14 · 1,055 · 11,66).

## Prüfung und Grenzen

32 Ansichten der vier Karten wurden in Chromium auf Hoch bei 720 × 405 Pixeln mit geladenen Lichtproben geprüft. Die fünf ausgewählten Positionen wurden zusätzlich auf Sparsam mit 50° im Stand und Ultra mit 110° in der Hocke aufgerufen. Die Bilder zeigen die aktuelle Spielwelt. Die Renderkosten der vorgeschlagenen GLBs stehen noch aus.

Für alle 21 Kampagnenplätze wurden die Hüllquader mit den vorhandenen Wänden und den transformierten [Modellgrenzen](../../../public/assets/models/manifest.json) verglichen. Jeder Platz blieb frei. Die 18 Innenplätze bestanden zusätzlich die Freiraumprüfung mit `context`, `occupied` und `issue` aus der [Möbelplatzierung](../../../tools/levels/assets.ts) in einer getrennten Probe mit temporären Maßen. Beim Koffer und beim Mikrofon wurde nur der jeweilige Träger ausgenommen. Ein separater Dreieckstest gegen die Original-GLBs bestätigte den Kontakt an der Auflage innerhalb von 1 mm und fand darüber keine Überschneidung.

Die [Montageregeln](../../../tools/levels/assetsInventory.ts) enthalten eigene Kontakte für den geneigten Gepäckrost und die Passagiertheke. Die [Montagetests](../../../tests/aurora-utilities.test.ts) prüfen alle neun Kampagnenmikrofone und den Sitz auf der Theke. Die [Bestzeitenrevisionen](../../../tools/levels/catalog.ts#L38) blieben unverändert.

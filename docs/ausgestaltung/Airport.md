# Airport · Mehr Tiefe zwischen den Gates

Alle fünf Modelle sind eingebaut. Auf die [Markierungsleuchten](index.html#airport/6) folgten [13 Lautsprecherzeilen](index.html#airport/7) im Klassiker und in der Kampagne. Die folgende Bestandsaufnahme dokumentiert den Ausgangsstand.

**Als erstes neues Blender-Modell empfehle ich eine geschlossene Kioskfront.** Sie gibt einer kahlen Wand am Ende eines Gangs einen erkennbaren Zweck. Ein heruntergelassener Metallrollladen mit einem verblichenen Presseschild passt zur menschenleeren Halle um 05:42 Uhr. Die Orientierung lässt sich schon mit dem vorhandenen Material verbessern. Im Transitsteg steht über dem Zugang „GATE / 57“, dahinter „B4“.

| [Klassiker · Blick vom Start](bilder/airport-00.jpg) | [01 · Letzter Aufruf](bilder/airport-01-03.jpg) |
| --- | --- |
| ![Abgehängte Schilder, Querträger und farbige Grafik an der Stirnwand](bilder/airport-00.jpg) | ![Weiße Wandfelder und eine Abzweigung in der Kampagne](bilder/airport-01-03.jpg) |
| [02 · Doppelterminal](bilder/airport-02-05.jpg) | [03 · Transitsteg](bilder/airport-03-06.jpg) |
| ![Eine Stütze verdeckt die Mitte der Abflugtafel](bilder/airport-02-05.jpg) | ![Zwei Bezeichnungen für dasselbe Gate](bilder/airport-03-06.jpg) |

## Was die vier Karten schon haben

Ausgewertet wurden zwölf Spielansichten je Karte, die [Klassiker-Geometrie](../../src/classics.json), die drei ausgelieferten Karten und die [Blender-Modelle](../../public/assets/models/manifest.json). Die Zahlen zählen dargestellte Modelle, auch wenn mehrere dieselbe Kollisionsfläche nutzen. Raum-IDs beginnen bei null. Alle Ortsangaben sind Weltkoordinaten in Metern.

| Karte | Bänke | Stützen | Gepäckwagen | Abflugtafeln | Gate-Schalter | Hängeschilder | Lichtbänder |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Klassiker](../../src/airport.ts) | 25 | 8 | 3 | 4 | 1 | 8 | 73 |
| [01](../../public/levels/airport-01.json) | 119 | 34 | 34 | 13 | 3 | 0 | 288 |
| [02](../../public/levels/airport-02.json) | 156 | 46 | 48 | 32 | 3 | 0 | 396 |
| [03](../../public/levels/airport-03.json) | 204 | 62 | 56 | 22 | 3 | 0 | 480 |

In **199 von 291 Kampagnenräumen** bestehen die Innenmodelle ausschließlich aus Lichtbändern, Bänken, Stützen und Wagen oder einer Teilmenge davon. In 52 Räumen bleiben nur Lichtbänder und Bänke. Die [Platzierung](../../tools/levels/assets.ts#L403) verteilt diese Möbel fast immer entlang massiver Wände. Im [Klassiker](bilder/airport-02.jpg) strukturieren dagegen Sitzgruppen, Hängeschilder, Querträger und großformatige [Terminalgrafiken](../../src/wayfinding.ts#L40) den Blick in mehreren Entfernungen. Seine offenen Fensterachsen sollten erhalten bleiben.

## Drei Verbesserungen mit vorhandenem Material

1. **Ein Gate, eine Bezeichnung.** Der [Kampagnenrenderer](../../src/renderCampaign.ts#L184) schreibt die um eins erhöhte Raum-ID an den Sturz. Die [Schaltergruppe](../../tools/levels/assets.ts#L365) verwendet B2, B3 und B4. Den Code einmal pro Gate aus der zugehörigen `gateplate.variant` übernehmen, Übergänge von beiden Seiten prüfen. Das betrifft 6 / 7 / 7 Zugänge auf 01 / 02 / 03. Raum 56 im Transitsteg ist B4. Die Raumnummer kann im Diagnosebericht bleiben.
2. **Abflugtafeln freistellen.** Die Sichtlinie vom Raummittelpunkt und vom gegenüberliegenden Durchgang zur Tafelmitte trifft in drei Räumen genau eine Stütze. In 02 sind das [Raum 68](bilder/airport-02-05.jpg) und [Raum 94](bilder/airport-02-07.jpg), in 03 Raum 58. Auf den jeweils 10 m langen Wänden wäre ein Tafelversatz um 2,6 m entlang X ein guter erster Versuch. Die 3,08 m breite Tafel behält dann 86 cm bis zur Raumkante. Vor Freigabe zusätzlich die vier Bildecken aus beiden Anlaufrichtungen prüfen. Die Stützen können bleiben.
3. **Wegweiser und Friese in die Kampagne holen.** Von elf speziell für Airport registrierten GLBs fehlt in der Kampagne nur [sign.glb](../../public/assets/models/sign.glb). Das [Modell](../../tools/blender/build_assets.py#L226) hat 786 Dreiecke, vier Materialgruppen und eine Anzeigeseite. Wo ein Gate direkt an eine Kreuzung grenzt, dort gezielt einen Wegweiser abhängen. An weiteren zwei bis vier Sichtenden je Karte den bestehenden Terminalfries in zwei gedeckten Farbvarianten aufgreifen. Die Grafiken je Motiv teilen und nur auf freie, massive Wände setzen.

| Karte | Mögliche Hängepunkte in der Kreuzungsmitte (X / Z) | Tatsächlicher Nachbar |
| --- | --- | --- |
| 01 | Raum 21 (35 / 25) und 37 (15 / 45) | B2 in −Z und B4 in +X |
| 02 | Raum 23 (15 / 25) | B2 in +Z |
| 03 | Raum 55 (75 / 45) und 68 (85 / 55) | B4 in +X und B4 in −Z |

Diese fünf Punkte sind bei einer Vorprüfung der Modellgrenzen frei. Das Schild hängt im [Klassiker](../../src/airport.ts#L84) mit der Mitte auf 3,43 m und der Unterkante auf 3,09 m. Zwei verlängerte Stangen überbrücken den Abstand von 4,25 m bis zur 7,25 m hohen Decke. Das erfordert eine eigene [Montageregel](../../tools/levels/assets.ts#L476) für das bisher [auf den Klassiker beschränkte Schild](../../tools/levels/assetsInventory.ts#L86). Die Anzeige zum ankommenden Spieler drehen und den Pfeil aus dessen Blickrichtung bestimmen. Das Schild darf nur ein benachbartes Gate nennen. Der Weg zum Ziel bleibt unbekannt.

### Sichtprobe am B4-Zugang

| [Spielstand](probe/airport-03-24-spiel.jpg) | [Entwurf in separater Prüfszene](probe/airport-03-24-entwurf.jpg) |
| --- | --- |
| ![GATE / 57 in der aktuellen Kampagne](probe/airport-03-24-spiel.jpg) | ![Ein Wegweiser B4, korrigierte Bezeichnung und ein Terminalfries in der Vorschau](probe/airport-03-24-entwurf.jpg) |

Der Entwurf macht die Kreuzung aus der Entfernung erkennbar. Aus der Nähe können die Stangen den Text am Sturz verdecken. An Zugängen mit Hängeschild würde ich die zusätzliche Beschriftung am Sturz weglassen und die goldene Einfassung behalten.

Der [Rendervergleich](probe/vergleich.json) erfasste je Qualitätsstufe 160 identische Kamerapositionen vor und nach der Anpassung. Die größte gemessene Zunahme lag in 01 bei vier Zeichenaufrufen und 1.682 Dreiecken, in 02 bei vier und 1.234 sowie in 03 mit Fries bei fünf und 2.470. Diese Werte betreffen nur die gezeigten Wegweiser, den Fries und die Gate-Codes. Die Auswirkungen auf die Bildrate und die Kosten neuer GLBs bleiben offen.

## Neue Blender-Modelle nach Wirkung

Die Stückzahlen gelten pro Karte als Vorschlag. Die Dreieckszahlen sind Budgets pro Modell für den ersten Entwurf. Die ersten beiden Modelle decken die größten Lücken im Innen- und Außenraum ab.

| Rang | Objekt und sichtbares Detail | Platzierung und Menge | Zielbudget |
| --- | --- | --- | --- |
| 1 | **Geschlossener Kiosk** mit Führungsschienen, Alulamellen, mattem Schildkasten und Schloss. Die Lamellenmitten als Textur ausführen, die Ränder profilieren. | 2 / 3 / 3 Fronten in 01 / 02 / 03. Direkt an eine durchgehende Wand oberhalb des Sockels, höchstens 10 cm tief. Keine leuchtende Türkontur. | 1.800–3.000 Dreiecke, 2 Materialien |
| 2 | **Leerer Gepäckanhänger** mit niedriger Ladefläche, Deichsel, Gummipuffern und zwei abgewetzten Reflektoren. | Ein Anhänger je Vorfeld am vorhandenen Schlepper. Die flache Kontur erhält den Blick auf Tower und Horizont. | 2.500–4.000, 2–3 Materialien |
| 3 | **Zweierbank mit Ladesäule**. Die mittlere Sitzschale der [Dreierbank](../../tools/blender/build_assets.py#L199) durch eine niedrige Ablage mit versenkten Buchsen ersetzen. | 6 / 8 / 10 vorhandene Bänke an Fenstern oder in Gate-Räumen austauschen. Im Klassiker je eine am Fenster in den Reihen bei Z 15,85 und 29,85. Gleicher Bodenanker und gleiche Hülle von 2,10 × 0,78 m. | Bis 4.500, 4 Materialien. Die aktuelle Bank hat 4.320 Dreiecke. |
| 4 | **Markierungsleuchte am Fenster** mit Druckgussfuß, Bernsteinlinse und Schutzkorb. | 3–5 Stück je Kampagnenkarte, gruppiert an ausgewählten Fensterachsen. Bevorzugt die vorhandene Geometrie wiederverwenden. Ein GLB lohnt sich bei feinerem Nahdetail. | 500–900, 2 Materialien |
| 5 | **Geschlossene Lautsprecherzeile mit Lüftungsgitter und Wartungsklappe** als schmales Wandmodul. | 2–4 an ausgewählten Innenwänden oberhalb der blauen Leiste, Unterkante ab 4,80 m. Im [Transferflügel des Klassikers](bilder/airport-07.jpg) bei 3,82 m Deckenhöhe den Einbau separat prüfen. | 600–1.100, 2 Materialien |

### Wo die erste Kioskfront passt

| [03 · Raum 0 im bestehenden Spiel](probe/airport-03-mass-0-spiel.jpg) | [03 · Größenprobe einer geschlossenen Presseverkaufsstelle](probe/airport-03-mass-0-entwurf.jpg) |
| --- | --- |
| ![Leere Wand neben der Bank im Transitsteg](probe/airport-03-mass-0-spiel.jpg) | ![Die gleiche Wand mit einem geschlossenen Kiosk in der Prüfszene](probe/airport-03-mass-0-entwurf.jpg) |

Die [Schrägansicht des Entwurfs](probe/airport-03-mass-1-entwurf.jpg) zeigt die geringe Bautiefe neben der Bank. Die Größenprobe besteht aus temporärer THREE.js-Geometrie. Das fertige GLB sollte vor allem an den Profilen und am unteren Schloss mehr Detail erhalten.

Für den Vorabtest kamen nur 10 m lange massive Wandseiten gegenüber einem echten Durchgang infrage. Start, Ziel und Gate-Räume blieben frei. Ein 4,80 m breiter Prüfkörper von 0,15 bis 3,30 m Höhe reservierte die ersten 80 cm vor der Wand mit weiteren 10 cm Abstand zu den transformierten GLB-Grenzen. Die Raumfolge der Referenzroute diente nachträglich zur Einschätzung der Sichtbarkeit. Die Platzierung kann ohne Lösungsweg erfolgen.

| Karte | Freie Wandseiten | Davon in Räumen der Referenzroute | Beispiel mit Wand-ID und Montagepunkt (X / Z) |
| --- | ---: | ---: | --- |
| [01](../kampagne/airport-01.json) | 27 | 12 | Raum 20, `v30-25` (29,90 / 25), Front nach −X |
| [02](../kampagne/airport-02.json) | 37 | 12 | Raum 44, `v0-45` (0,10 / 45), Front nach +X |
| [03](../kampagne/airport-03.json) | 46 | 16 | Raum 0, `h5-0` (5 / 0,10), Front nach +Z |

Das sind geometrische Kandidaten. Je Wand und Raum höchstens eine Front auswählen, mit etwas Abstand zur nächsten. Den Abstand zum Sockel, den Spieler in der Hocke und die freie Sicht vom gegenüberliegenden Durchgang im Spiel prüfen.

### Warum das Vorfeld eine eigene Behandlung braucht

| [Klassiker · Vorfeld](../tug-apron.jpg) | [01 · Blick aus der Kampagne](bilder/airport-01-11.jpg) |
| --- | --- |
| ![Markierungsleuchte vor dem Schlepper, Bodenlinsen und Tower](../tug-apron.jpg) | ![Die gleiche Tiefenstaffelung ohne Leuchte im Nahbereich](bilder/airport-01-11.jpg) |

Auch in [02](bilder/airport-02-11.jpg) und [03](bilder/airport-03-11.jpg) bleiben der Schlepper und der Tower an denselben relativen Positionen. Die [Vorfeldroutine](../../src/airfield.ts#L153) endet in der Kampagne vor den orangefarbenen Pfosten und den blauen Einbaulinsen. Die Shader-Lichtspuren sind schon da. Für eine Übernahme der Linsen die alten absoluten X-Werte durch **Kartenbreite + 2, + 7, + 12 m** ersetzen und Z relativ zur Vorfeldmitte an den vorhandenen 2,4-m-Takt koppeln. Die Marker am Glas leicht seitlich zum Fensterpfosten setzen. Keine weiteren dynamischen Lichtquellen einsetzen.

Für den Anhänger liegt der Kupplungspunkt gemäß [Modellmanifest](../../public/assets/models/manifest.json) bei **X = Breite + 9,5 m, Y = −0,385 m, Z = Tiefe / 2 + 4,503 m**. Der Wagen folgt in −Z, seine Reifen stehen auf Y = −0,70 m. Den [Schlepperschatten](../../src/tug.ts#L51) um eine eigene Kontaktfläche unter den Anhängerrädern ergänzen. Die [Vorfeldprüfung](../../tools/levels/assets.ts#L462) kennt bisher nur Tower und Schlepper. Sie benötigt einen eigenen Fall für die Kupplung, den Radkontakt und den Abstand zu den markierten Fahrspuren.

## Abnahme für einen ersten Durchgang

* Zunächst die Tafeln und Gate-Codes korrigieren. Je einen Kiosk auf den drei Testwänden, einen Wegweiser je passender Kreuzung und einen Anhänger erproben. Bilderpaare aus identischen Posen mit 70° und 110° Sichtfeld, im Stehen und geduckt prüfen.
* Die [Instanzierung](../../src/kit.ts#L256) gruppiert nach Modell und Variante. Für zwei verschiedene Schildaufdrucke entstehen bei vier Materialgruppen bis zu acht zusätzliche Zeichenaufrufe für die Schildkörper. Außenobjekte erhalten in der [Sichtbarkeitsprüfung](../../src/visibility.ts#L27) Raum −1 und bleiben bei der Raumauswahl aktiv. Das spricht für wenige kompakte Gruppen auf dem Vorfeld.
* Für den Vergleich die gleichen Kamerapositionen in Hoch und Sparsam wiederholen. Als erste Zielgröße pro Blick höchstens 15 zusätzliche Zeichenaufrufe und 20.000 zusätzliche Dreiecke anstreben. Bildzeiten auf dem Zielgerät separat messen. Die Zahlen sind Entwurfsziele, keine zugesicherte Leistungsreserve.
* Alle neuen Modelle samt Ankern in den [Blender-Prüflauf](../../tools/blender/check.mjs) und die [Platzierungsregeln](../../tools/levels/assetsInventory.ts) aufnehmen. Die Platzierung beim Build berechnen. Bei unveränderten Kollisionsflächen und unverändertem Grundriss bleibt die [Layoutrevision für Bestzeiten](../../tools/levels/catalog.ts#L38) erhalten. Kollisionen, Weglängen, Zielerreichbarkeit und freie Kamerafahrten erneut prüfen. Der Prüfbericht selbst verändert weder Spiel noch Karten.
